"use client";
import { Copiable } from "@/components/copiar";
import Link from "next/link";
import { useTituloPestana } from "@/components/titulo-pestana";
import { useParams } from "next/navigation";
import { Cop, Pagina, Sem } from "@/components/ui";
import { Icono } from "@/components/iconos";
import { useDemo } from "@/lib/demo/estado";
import { parametros as par } from "@/lib/demo/datos";
import { diasEntre, pesos } from "@/lib/reglas/numeros";
import { NOMBRES_ALERTA_PROVEEDOR, type AlertasProveedor } from "@/lib/reglas";

export default function Ficha() {
  const { id } = useParams<{ id: string }>();
  const { datos } = useDemo();
  const p = datos.padron.find((x) => x.id === id);
  useTituloPestana(`${p?.nombre ?? `Proveedor ${id}`} · Centinela`);
  const e = datos.proveedores.find((x) => x.id === id);
  if (!p || !e) return <Pagina titulo="Proveedor no encontrado"><Link href="/proveedores">Volver</Link></Pagina>;
  const dias = diasEntre(par.fecha_emergencia, p.fechaMatricula);
  const filas: [keyof AlertasProveedor, string, string][] = [
    ["recienCreado", `Matriculado el ${p.fechaMatricula}: ${dias < 0 ? `${-dias} días después` : `${dias} días antes`} de la emergencia (alerta si son menos de ${par.dias_recien_creado})`, "RUES"],
    ["sinRenovar", `Último año renovado: ${p.ultimoAnoRenovado}`, "RUES"],
    ["sinTrayectoria", `${p.contratosPrevios} contratos públicos previos`, "SECOP, perfil"],
    ["sancionado", p.sanciones === 1 ? "1 sanción registrada" : `${p.sanciones} sanciones registradas`, "SECOP, sanciones, y Procuraduría"],
    ["conflictoInteres", p.representanteServidor ? "El representante legal es servidor público" : "El representante no aparece como servidor público", "SIGEP"],
    ["tamanoAtipico", `Comprometido COP ${pesos(e.comprometido)} frente a ingresos declarados COP ${pesos(p.ingresos)}`, "RUES, información financiera"],
    ["sinRutOBeneficiarios", `RUT ${p.rutActivo ? "activo" : "inactivo"} · beneficiarios finales ${p.beneficiariosFinales ? "registrados" : "sin registrar"}`, "DIAN y RUB (simulado)"],
  ];
  const asig = datos.asignaciones.filter((a) => a.proveedor === id);
  const fact = datos.facturas.filter((f) => f.proveedor === id);
  return (
    <Pagina titulo={p.nombre ?? p.id} sub={<>NIT <Copiable valor={p.nit} de="NIT" /> (ficticio) · CIIU <span className="mono">{p.ciiu}</span> · inscrito en Centinela el {p.inscripcion}{p.zonaAfectada ? " · de la zona afectada" : ""}</>}
      acciones={<Link className="btn btn-sec" href="/proveedores"><Icono nombre="atras" tam={16} />Volver a proveedores</Link>}>
      <section className="panel fila" style={{ alignItems: "center", gap: 28 }}>
        <div><div className="sec" style={{ fontSize: 12 }}>Semáforo</div><Sem palabra={e.semaforo} /></div>
        <div><div className="sec" style={{ fontSize: 12 }}>Límite</div><Cop v={e.limite} /></div>
        <div><div className="sec" style={{ fontSize: 12 }}>Comprometido</div><Cop v={e.comprometido} /></div>
        <div className="sec" style={{ marginLeft: "auto", fontSize: 13 }}>
          {datos.inscritos.find((x) => x.id === id)?.origen === "croma" ? "Inscrito con datos consultados en fuentes oficiales al momento de la inscripción." : "Proveedor ficticio de la demo: sus datos son de ejemplo y no se consultan."}{" "}
          <Link href="/proveedores#verificar-nit">Verificar un NIT real</Link> en RUES y SECOP.
        </div>
      </section>
      <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
        <thead><tr><th>Revisión</th><th>Resultado</th><th>Dato</th><th>Fuente</th></tr></thead>
        <tbody>
          {filas.map(([k, dato, fuente]) => (
            <tr key={k}><td className="celda-titulo"><strong>{NOMBRES_ALERTA_PROVEEDOR[k]}</strong></td><td data-titulo="Resultado"><span className={`sem ${e.alertas[k] ? "sem-rojo" : "sem-verde"}`}>{e.alertas[k] ? "Revisar" : "Sin alerta"}</span></td><td data-titulo="Dato">{dato}</td><td className="sec" data-titulo="Fuente">{fuente}</td></tr>
          ))}
        </tbody>
      </table></div></div>
      <p className="sec" style={{ fontSize: 12, marginTop: -8 }}>
        Límite = COP {pesos(par.limite_base)}{diasEntre(p.inscripcion, par.fecha_emergencia) > par.tarde_dias ? ` × ${par.factor_tarde_bp / 100} % por inscripción tardía` : ""}{p.zonaAfectada ? ` × ${par.factor_local_bp / 100} % por ser local` : ""}.
      </p>
      <div className="fila">
        <section style={{ flex: 1 }}>
          <h2>Asignaciones</h2>
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla"><tbody>{asig.map((a) => <tr key={a.id}><td><Link className="ficha" href={`/asignaciones/${a.id}`} aria-label={`Ver detalle de la asignación ${a.id}`}>{a.id}</Link></td><td>{a.rubro}</td><td className="num"><Cop v={a.monto} /></td><td><Sem palabra={a.decisionActual} /></td></tr>)}</tbody></table></div></div>
        </section>
        <section style={{ flex: 1 }}>
          <h2>Facturas</h2>
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla"><tbody>{fact.map((f) => <tr key={f.id}><td><Link className="ficha" href={`/facturas/${f.id}`} aria-label={`Ver detalle de la factura ${f.id}`}>{f.id}</Link></td><td>{f.rubro}</td><td className="num"><Cop v={f.evaluacion.valor} /></td><td><Sem palabra={f.flujo.estado} /></td></tr>)}</tbody></table></div></div>
        </section>
      </div>
    </Pagina>
  );
}
