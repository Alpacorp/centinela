"use client";
import { useMemo, useState } from "react";
import { Cop, Pagina, Sem } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { HOY_DEMO, nombreProveedor, parametros, semilla } from "@/lib/demo/datos";
import { decidirAsignacion, limiteProveedor, proponerFuente, revisarAsignacion } from "@/lib/reglas";

function NuevaAsignacion() {
  const { datos, asignar, usuario } = useDemo();
  const [rubro, setRubro] = useState("Salud");
  const [proveedor, setProveedor] = useState("P06");
  const [monto, setMonto] = useState("10000000");
  const [municipio, setMunicipio] = useState("Pereira");
  const [fecha, setFecha] = useState(HOY_DEMO);
  const [fuenteElegida, setFuenteElegida] = useState<string>("");
  const [creada, setCreada] = useState<string | null>(null);
  const [errorAsignar, setErrorAsignar] = useState<string | null>(null);

  const m = Math.max(0, Math.round(Number(monto.replace(/\D/g, "")) || 0));
  const propuesta = proponerFuente(m, fecha, semilla.movimientos, datos.reservas);
  const fuente = fuenteElegida || propuesta || "M01";
  const prov = semilla.proveedores.find((p) => p.id === proveedor)!;
  const semaforo = datos.proveedores.find((p) => p.id === proveedor)!.semaforo;
  const revision = useMemo(() => revisarAsignacion(
    { id: "nueva", fecha, rubro, proveedor, monto: m, municipio, fuente },
    { movimientos: semilla.movimientos, rubros: semilla.rubros, cambios: semilla.cambios, municipios: semilla.municipios, reservas: datos.reservas, limiteProveedor: limiteProveedor(prov, parametros) },
  ), [fecha, rubro, proveedor, m, municipio, fuente, datos.reservas, prov]);
  const decision = decidirAsignacion(revision, semaforo);
  const puede = usuario?.rol === "coordinadora";

  const checks: [string, boolean, string][] = [
    ["Tope del rubro", revision.cabeTope, `Comprometido COP ${revision.comprometidoRubro.toLocaleString("es-CO")} + este monto, de un tope de COP ${revision.tope.toLocaleString("es-CO")}`],
    ["Reporte 054", revision.en054, revision.en054 ? `${municipio} tiene afectación reportada` : `${municipio} no tiene afectación reportada`],
    ["Límite del proveedor", revision.cabeLimite, `Ya tenía COP ${revision.comprometidoProveedor.toLocaleString("es-CO")} de un límite de COP ${revision.limite.toLocaleString("es-CO")}`],
    ["Fuente", revision.fuenteSirve, `${fuente}: saldo COP ${revision.saldoFuente.toLocaleString("es-CO")}${revision.motivoFuente === "destino" ? " · solo financia su rubro" : revision.motivoFuente === "no_ha_llegado" ? " · todavía no había llegado" : ""}`],
  ];

  return (
    <section className="panel pila" style={{ gap: 12 }}>
      <h2 style={{ margin: 0 }}>Nueva asignación</h2>
      <div className="fila" style={{ flexWrap: "wrap", gap: 12 }}>
        <label className="campo">Rubro<select value={rubro} onChange={(e) => setRubro(e.target.value)}>{semilla.rubros.map((r) => <option key={r.nombre}>{r.nombre}</option>)}</select></label>
        <label className="campo">Proveedor<select value={proveedor} onChange={(e) => setProveedor(e.target.value)}>{semilla.proveedores.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.nombre}</option>)}</select></label>
        <label className="campo">Monto (COP)<input className="mono" inputMode="numeric" value={m.toLocaleString("es-CO")} onChange={(e) => setMonto(e.target.value)} style={{ width: 150, textAlign: "right" }} /></label>
        <label className="campo">Municipio<select value={municipio} onChange={(e) => setMunicipio(e.target.value)}>{semilla.municipios.map((x) => <option key={x.divipola}>{x.nombre}</option>)}</select></label>
        <label className="campo">Fecha<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <label className="campo">Fuente {propuesta && !fuenteElegida && <span>(propuesta)</span>}
          <select value={fuente} onChange={(e) => setFuenteElegida(e.target.value)}>
            {semilla.movimientos.filter((x) => x.tipo === "Entrada").map((x) => <option key={x.id} value={x.id}>{x.id}{x.destino ? ` · solo ${x.destino}` : " · libre"}</option>)}
          </select>
        </label>
      </div>
      <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla">
        <thead><tr><th style={{ width: 170 }}>Revisión</th><th style={{ width: 90 }}>Resultado</th><th>Dato</th></tr></thead>
        <tbody>
          {checks.map(([n, ok, d]) => (
            <tr key={n}><td>{n}</td><td><span className={`sem ${ok ? "sem-verde" : "sem-rojo"}`}>{ok ? "Pasa" : "Falla"}</span></td><td>{d}</td></tr>
          ))}
          <tr><td>Semáforo del proveedor</td><td><Sem palabra={semaforo} /></td><td>{semaforo === "Rojo" ? "Si pasa lo demás, queda En revisión y la decide control interno" : semaforo === "Amarillo" ? "Se muestra como aviso" : "Sin alertas"}</td></tr>
        </tbody>
      </table></div></div>
      <div className="fila" style={{ alignItems: "center" }}>
        <Sem palabra={decision} />
        <span>{revision.porQue}</span>
        <button className="btn" style={{ marginLeft: "auto" }} disabled={!puede || m <= 0}
          onClick={() => {
            const r = asignar({ fecha, rubro, proveedor, monto: m, municipio, fuente });
            setCreada("id" in r ? r.id : null);
            setErrorAsignar("error" in r ? r.error : null);
          }}>Asignar</button>
      </div>
      {!puede && <p className="sec" style={{ margin: 0, fontSize: 12 }}>Solo la coordinadora asigna. Puedes probar la revisión.</p>}
      {errorAsignar && <div className="error" role="alert">{errorAsignar}</div>}
      {creada && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>Quedó registrada como {creada}. Mírala abajo en la lista.</div>}
    </section>
  );
}

export default function Asignaciones() {
  const { datos, usuario, decidirAsignacion: decidir } = useDemo();
  const [nota, setNota] = useState<Record<string, string>>({});
  const [error, setError] = useState<Record<string, string | null>>({});
  return (
    <Pagina titulo="Asignaciones" sub="Cada compromiso con un proveedor pasa por cuatro revisiones y el semáforo del proveedor. «Asignación» es lo que el lienzo llama orden de compra."
      roles={["coordinadora", "control_interno"]}>
      <NuevaAsignacion />
      <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla">
        <thead><tr><th>ID</th><th>Fecha</th><th>Rubro</th><th>Proveedor</th><th>Municipio</th><th className="num">Monto</th><th>Fuente</th><th>Por qué</th><th>Decisión</th></tr></thead>
        <tbody>
          {[...datos.asignaciones].reverse().map((a) => (
            <tr key={a.id} id={a.id}>
              <td><span className="ficha">{a.id}</span></td><td className="mono">{a.fecha}</td><td>{a.rubro}</td>
              <td>{nombreProveedor(a.proveedor)} <Sem palabra={a.semaforoProveedor} /></td><td>{a.municipio}</td>
              <td className="num"><Cop v={a.monto} /></td><td className="mono">{a.fuente}</td><td>{a.revision.porQue}</td>
              <td style={{ minWidth: 150 }}>
                <Sem palabra={a.decisionActual} />
                {a.decisionActual === "En revisión" && usuario && (usuario.rol === "control_interno" || usuario.rol === "coordinadora") && (
                  <div className="pila" style={{ gap: 4, marginTop: 6 }}>
                    <input aria-label={`Nota para ${a.id}`} placeholder="Nota" value={nota[a.id] ?? ""} onChange={(e) => setNota({ ...nota, [a.id]: e.target.value })}
                      style={{ font: "inherit", fontSize: 13, border: "1px solid var(--linea-fuerte)", borderRadius: "var(--r-campo)", padding: "3px 8px" }} />
                    <div className="fila" style={{ gap: 4 }}>
                      <button className="btn" style={{ padding: "3px 8px", fontSize: 12 }} onClick={() => setError({ ...error, [a.id]: decidir(a.id, "aprobar", nota[a.id] ?? "") })}>Aprobar</button>
                      <button className="btn btn-sec" style={{ padding: "3px 8px", fontSize: 12 }} onClick={() => setError({ ...error, [a.id]: decidir(a.id, "rechazar", nota[a.id] ?? "") })}>Rechazar</button>
                    </div>
                    {error[a.id] && <div className="error" style={{ fontSize: 12 }}>{error[a.id]}</div>}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </Pagina>
  );
}
