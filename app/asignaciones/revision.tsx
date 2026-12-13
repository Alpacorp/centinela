"use client";
// La revisión automática de una asignación, igual en el formulario (antes de asignar) y en el detalle (ya registrada).
import { Etiqueta, Sem } from "@/components/ui";
import { Ayuda } from "@/components/ayuda";
import type { RevisionAsignacion } from "@/lib/reglas/asignacion";

const cop = (n: number) => `COP ${n.toLocaleString("es-CO")}`;

/** Qué pasa con la plata según la decisión. */
export function efectoDecision(decision: string): string {
  if (decision === "Bloqueada") return "No compromete ni un peso: no reserva cupo del rubro ni saldo del aporte. Queda registrado el intento con su motivo.";
  if (decision === "En revisión") return "Reserva el cupo y el saldo mientras control interno decide, porque el proveedor está en rojo.";
  if (decision === "Rechazada") return "Control interno la negó: el cupo del rubro y el saldo del aporte quedaron libres otra vez.";
  return "Reservó el cupo del rubro y el saldo del aporte. El proveedor ya puede entregar y cargar su factura.";
}

export function TablaRevision({ revision, semaforo, municipio, fuente, antes = true }: {
  revision: RevisionAsignacion; semaforo: string; municipio: string; fuente: string; antes?: boolean;
}) {
  // Cada comprobación dice qué mira, qué evita y con qué dato lo decide. Las cuatro primeras frenan; el semáforo avisa.
  const filas: { nombre: string; ayuda: string; evita: string; pasa: boolean; dato: string }[] = [
    { nombre: "Tope del rubro", pasa: revision.cabeTope,
      ayuda: "Cada rubro tiene un máximo: un porcentaje de la plata disponible del fondo. Se suma lo ya comprometido más este monto y se compara con ese máximo.",
      evita: "Que un rubro gaste más de lo que tiene aprobado",
      dato: `Comprometido ${cop(revision.comprometidoRubro)} + este monto, de un tope de ${cop(revision.tope)}` },
    { nombre: "Municipio afectado", pasa: revision.en054,
      ayuda: "La emergencia solo cubre los municipios con afectación según el Reporte 054 de la UNGRD. En la demo la lista es una muestra simulada.",
      evita: "Que se compre para un municipio que no está en el Reporte 054 de la UNGRD",
      dato: revision.en054 ? `${municipio} tiene afectación reportada` : `${municipio} no tiene afectación reportada` },
    { nombre: "Límite del proveedor", pasa: revision.cabeLimite,
      ayuda: "Cada proveedor tiene un máximo de plata en la emergencia. Sube si es de la zona afectada y baja si se inscribió tarde.",
      evita: "Que un solo proveedor concentre la plata de la emergencia",
      dato: `Ya tenía ${cop(revision.comprometidoProveedor)} de un límite de ${cop(revision.limite)}` },
    { nombre: "Aporte que la paga", pasa: revision.fuenteSirve,
      ayuda: "Toda asignación dice de qué aporte sale la plata. El aporte sirve si ya había llegado en esa fecha, si es de uso libre o es para este mismo rubro, y si su saldo alcanza.",
      evita: "Que se comprometa plata que no ha llegado, que no alcanza o que es para otro rubro",
      dato: `${fuente}: saldo ${cop(revision.saldoFuente)}${revision.motivoFuente === "destino" ? " · solo financia su rubro" : revision.motivoFuente === "no_ha_llegado" ? " · todavía no había llegado" : ""}` },
  ];
  return (
    <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
      <caption className="tabla-titulo">{antes ? "Revisión automática antes de comprometer" : "Revisión automática que tuvo"} <span className="sec">· cuatro comprobaciones que frenan y una que avisa</span></caption>
      <thead><tr>
        <th style={{ width: 220 }}>Comprobación<Ayuda de="Comprobación" termino="comprobacion" /></th>
        <th>Qué evita<Ayuda de="Qué evita" termino="queEvita" /></th>
        <th style={{ width: 140 }}>Resultado<Ayuda de="Resultado" termino="resultado" /></th>
        <th>Con qué dato<Ayuda de="Con qué dato" termino="dato" /></th>
      </tr></thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.nombre} className={f.pasa ? undefined : "fila-roja"}>
            <td className="celda-titulo"><strong>{f.nombre}</strong><Ayuda de={f.nombre} texto={f.ayuda} /></td>
            <td data-titulo="Qué evita" className="sec">{f.evita}</td>
            <td data-titulo="Resultado"><span className={`sem ${f.pasa ? "sem-verde" : "sem-rojo"}`}>{f.pasa ? "Pasa" : "No pasa"}</span></td>
            <td data-titulo="Con qué dato">{f.dato}</td>
          </tr>
        ))}
        <tr>
          <td className="celda-titulo"><strong>Semáforo del proveedor</strong><Ayuda de="Semáforo del proveedor" termino="semaforo" /> <Etiqueta tono="gris">Avisa</Etiqueta></td>
          <td data-titulo="Qué evita" className="sec">Que se contrate sin mirar las alertas del proveedor</td>
          <td data-titulo="Resultado"><Sem palabra={semaforo} /></td>
          <td data-titulo="Con qué dato">{semaforo === "Rojo" ? "No bloquea: si pasa lo demás, queda En revisión y la decide control interno" : semaforo === "Amarillo" ? "No bloquea: se muestra como aviso" : "Sin alertas"}</td>
        </tr>
      </tbody>
    </table></div></div>
  );
}

export function ClaveDecisiones() {
  return (
    <ul className="clave clave-barras" aria-label="Qué significa cada resultado">
      <li><Sem palabra="Aprobada" />&nbsp;Pasan las cuatro y el proveedor no está en rojo.</li>
      <li><Sem palabra="En revisión" />&nbsp;Pasan las cuatro, pero el proveedor está en rojo: decide control interno.</li>
      <li><Sem palabra="Bloqueada" />&nbsp;Alguna no pasa: no compromete plata.</li>
    </ul>
  );
}
