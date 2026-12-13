-- 13 de diciembre de 2026. El libro de eventos ahora registra movimientos del fondo y cambios de
-- porcentaje entre rubros y la inscripción de proveedores, además de facturas y asignaciones. Esta migración solo amplía la lista
-- de objetos admitidos: no toca filas existentes (la tabla sigue siendo de solo inserción).
alter table public.decisiones drop constraint if exists decisiones_objeto_check;
alter table public.decisiones add constraint decisiones_objeto_check
  check (objeto in ('factura', 'asignacion', 'movimiento', 'reparto', 'proveedor'));
