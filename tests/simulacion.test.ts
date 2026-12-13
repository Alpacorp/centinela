import { describe, expect, it } from "vitest";
import { lineaDeTiempo, FECHA_SISMO } from "@/lib/demo/simulacion";
import { calcular, ESTADO_INICIAL } from "@/lib/demo/eventos";
import { CORTE_DEMO, HOY_DEMO, semilla } from "@/lib/demo/datos";

describe("simulación de la emergencia", () => {
  const linea = lineaDeTiempo();
  const fin = linea[linea.length - 1].acumulado;
  const d = calcular(ESTADO_INICIAL);

  it("empieza con el sismo y va en orden de fecha", () => {
    expect(linea[0]).toMatchObject({ clase: "sismo", fecha: FECHA_SISMO });
    for (let i = 1; i < linea.length; i++) expect(linea[i].fecha >= linea[i - 1].fecha).toBe(true);
  });

  it("incluye cada movimiento, cambio, asignación y factura de la semilla una sola vez", () => {
    const n = 1 + semilla.movimientos.length + semilla.cambios.length + semilla.asignaciones.length + semilla.facturas.length;
    expect(linea).toHaveLength(n);
    expect(new Set(linea.map((s) => s.clave)).size).toBe(n);
  });

  it("termina con las mismas cifras que el motor", () => {
    expect(fin.vigente).toBe(1_140_000_000);
    expect(fin.comprometido).toBe(d.cuadre.total.comprometido);
    expect(fin.facturas).toBe(35);
    const de = (e: string) => d.facturas.filter((f) => f.evaluacion.estado === e);
    expect(fin.pasaron).toBe(de("Para pago").length);
    expect(fin.enRevision).toBe(de("En revisión").length);
    expect(fin.retenidas).toBe(13);
    expect(fin.retenido).toBe(350_750_000);
    expect(fin.facturado).toBe(d.facturas.reduce((t, f) => t + f.evaluacion.valor, 0));
    expect(fin.facturado).toBeGreaterThan(fin.retenido);
    expect(linea[0].acumulado.facturado).toBe(0);
    expect(fin.pasaron + fin.enRevision + fin.retenidas).toBe(35);
  });

  it("el movimiento sin respaldo no suma al fondo", () => {
    const m04 = linea.find((s) => s.clave === "M04")!;
    const antes = linea[linea.indexOf(m04) - 1].acumulado.vigente;
    expect(m04.resultado).toBe("Sin respaldo");
    expect(m04.acumulado.vigente).toBe(antes);
  });

  it("el hoy de la demo va después de todo dato de la semilla (F35 es del día de corte)", () => {
    const f35 = semilla.facturas.find((f) => f.id === "F35")!;
    expect(CORTE_DEMO).toBe(f35.fecha);
    expect(HOY_DEMO).toBe("2026-10-29");
    for (const x of [...semilla.movimientos, ...semilla.asignaciones, ...semilla.facturas]) expect(x.fecha < HOY_DEMO).toBe(true);
  });
});
