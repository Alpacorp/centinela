-- Centinela · decisiones de la demo y bitácora encadenada (docs/05-arquitectura.md, D12).
-- Las dos tablas solo admiten INSERT: un disparador rechaza UPDATE, DELETE y TRUNCATE, también para la llave secreta.
-- El navegador no entra: RLS activo y sin políticas para anon ni authenticated. Solo el servidor escribe.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- Cada acción de la demo es una fila. El estado (saldos, estados de factura) no se guarda: se recalcula con el motor.
create table if not exists public.decisiones (
  seq           bigint generated always as identity primary key,
  corrida       uuid        not null,            -- una por navegador; «Reiniciar la demo» abre otra
  posicion      integer     not null check (posicion >= 0),
  objeto        text        not null check (objeto in ('factura', 'asignacion')),
  objeto_id     text        not null,
  accion        text        not null,
  nota          text        not null default '',
  quien         text        not null,
  cuando        timestamptz not null,
  evento        jsonb       not null,            -- el evento completo, para rehacer el estado
  registrado_en timestamptz not null default now(),
  unique (corrida, posicion)                     -- dos pestañas no escriben la misma posición
);

create index if not exists decisiones_objeto on public.decisiones (objeto, objeto_id);

-- Bitácora: cada fila guarda el hash de la anterior. Cambiar una fila rompe la cadena.
create table if not exists public.auditoria (
  seq           bigint generated always as identity primary key,
  tabla         text        not null,
  fila          bigint      not null,
  accion        text        not null,
  antes         jsonb,
  despues       jsonb       not null,
  quien         text        not null,
  cuando        timestamptz not null default now(),
  hash_anterior text,
  hash          text        not null
);

create or replace function public.solo_insertar() returns trigger
language plpgsql as $$
begin
  raise exception 'La tabla % solo admite inserciones', tg_table_name using errcode = '42501';
end $$;

drop trigger if exists decisiones_solo_insertar on public.decisiones;
create trigger decisiones_solo_insertar before update or delete on public.decisiones
  for each row execute function public.solo_insertar();
drop trigger if exists decisiones_sin_truncate on public.decisiones;
create trigger decisiones_sin_truncate before truncate on public.decisiones
  for each statement execute function public.solo_insertar();

drop trigger if exists auditoria_solo_insertar on public.auditoria;
create trigger auditoria_solo_insertar before update or delete on public.auditoria
  for each row execute function public.solo_insertar();
drop trigger if exists auditoria_sin_truncate on public.auditoria;
create trigger auditoria_sin_truncate before truncate on public.auditoria
  for each statement execute function public.solo_insertar();

-- hash = SHA-256(hash anterior | tabla | fila | acción | después). El candado serializa la cadena.
create or replace function public.hash_auditoria(anterior text, tabla text, fila bigint, accion text, despues jsonb) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(digest(coalesce(anterior, '') || '|' || tabla || '|' || fila::text || '|' || accion || '|' || despues::text, 'sha256'), 'hex')
$$;

create or replace function public.auditar_decision() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  previo text;
  fila   jsonb := to_jsonb(new);
begin
  perform pg_advisory_xact_lock(hashtext('centinela.auditoria'));
  select hash into previo from public.auditoria order by seq desc limit 1;
  insert into public.auditoria (tabla, fila, accion, despues, quien, hash_anterior, hash)
  values ('decisiones', new.seq, 'insert', fila, new.quien, previo, public.hash_auditoria(previo, 'decisiones', new.seq, 'insert', fila));
  return new;
end $$;

drop trigger if exists decisiones_auditar on public.decisiones;
create trigger decisiones_auditar after insert on public.decisiones
  for each row execute function public.auditar_decision();

-- Recorre la cadena y devuelve las filas que no cuadran. Vacío = intacta.
create or replace function public.verificar_auditoria()
returns table (seq bigint, motivo text)
language plpgsql stable set search_path = public, extensions as $$
declare
  r record;
  previo text := null;
begin
  for r in select * from public.auditoria a order by a.seq loop
    if r.hash_anterior is distinct from previo then
      seq := r.seq; motivo := 'el hash anterior no coincide con la fila previa'; return next;
    end if;
    if r.hash <> public.hash_auditoria(r.hash_anterior, r.tabla, r.fila, r.accion, r.despues) then
      seq := r.seq; motivo := 'el contenido no coincide con su hash'; return next;
    end if;
    previo := r.hash;
  end loop;
end $$;

-- Cerrado para el navegador: sin políticas, anon y authenticated no leen ni escriben.
alter table public.decisiones enable row level security;
alter table public.auditoria  enable row level security;
revoke all on public.decisiones, public.auditoria from anon, authenticated;
revoke execute on function public.verificar_auditoria() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.verificar_auditoria() to service_role;
  end if;
end $$;
