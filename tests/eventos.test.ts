import { describe, expect, it } from "vitest";
import { aplicarEvento, calcular, ESTADO_INICIAL, esquemaEvento, reconstruir, type Evento } from "@/lib/demo/eventos";
import { registrarEvento, repositorioEnMemoria } from "@/lib/db/registro";

const T0 = "2026-12-12T15:00:00.000Z";
const CORRIDA = "6f1c2a7e-3b4d-4e5f-8a9b-0c1d2e3f4a5b";
type SinHora = Evento extends infer E ? (E extends Evento ? Omit<E, "cuando"> & { cuando?: string } : never) : never;
const ev = (e: SinHora) => ({ cuando: T0, ...e }) as Evento;

const firma1 = ev({ tipo: "factura", id: "F08", quien: "ci-1", accion: { tipo: "firmar_liberacion", justificacion: "Paz y salvo presentado" } });
const firma2 = ev({ tipo: "factura", id: "F08", quien: "pagos-1", accion: { tipo: "firmar_liberacion", justificacion: "Cuenta registrada verificada" } });

describe("eventos de la demo", () => {
  it("sin eventos, el estado es la semilla de la hoja", () => {
    const d = calcular(ESTADO_INICIAL);
    expect(d.cuadre.total.paraPago).toBe(399_000_000);
    expect(d.facturas.filter((f) => f.flujo.estado === "Retenida")).toHaveLength(13);
  });

  it("liberar F08 con dos firmas la pasa a Para pago y el cuadre se recalcula", () => {
    const { estado, error } = reconstruir([firma1, firma2]);
    expect(error).toBeNull();
    const d = calcular(estado);
    expect(d.facturas.find((f) => f.id === "F08")!.flujo.estado).toBe("Para pago");
    expect(d.cuadre.total.paraPago).toBe(435_000_000);
    expect(estado.decisiones.map((x) => x.accion)).toEqual(["liberar:firma_1", "liberar"]);
  });

  it("la segunda firma pide la nota propia de pagos y la guarda junto a la de control interno", () => {
    const sinNota = ev({ tipo: "factura", id: "F08", quien: "pagos-1", accion: { tipo: "firmar_liberacion", justificacion: " " } });
    const copiada = ev({ tipo: "factura", id: "F08", quien: "pagos-1", accion: { tipo: "firmar_liberacion", justificacion: "Paz y salvo presentado" } });
    const error = "La segunda firma pide tu propia nota: qué revisaste antes de liberar el pago.";
    expect(reconstruir([firma1, sinNota]).error).toBe(`Evento 2: ${error}`);
    expect(reconstruir([firma1, copiada]).error).toBe(`Evento 2: ${error}`);
    const { estado } = reconstruir([firma1, firma2]);
    expect(estado.decisiones.at(-1)!.nota).toBe("Paz y salvo presentado · Pagos: Cuenta registrada verificada (firmas: ci-1, pagos-1)");
  });

  it("una entrega parcial liberada se paga solo por lo recibido y deja la nota crédito", () => {
    // F35: 300 kits facturados a COP 95.000, llegaron 210.
    const f1 = ev({ tipo: "factura", id: "F35", quien: "ci-1", accion: { tipo: "firmar_liberacion", justificacion: "Se paga lo entregado" } });
    const f2 = ev({ tipo: "factura", id: "F35", quien: "pagos-1", accion: { tipo: "firmar_liberacion", justificacion: "Acta de 210 kits revisada" } });
    const pago = ev({ tipo: "factura", id: "F35", quien: "pagos-1", accion: { tipo: "pagar" } });
    const antes = calcular(ESTADO_INICIAL).cuadre.total.pagado;
    const { estado, error } = reconstruir([f1, f2, pago]);
    expect(error).toBeNull();
    const d = calcular(estado);
    const f = d.facturas.find((x) => x.id === "F35")!;
    expect(f.evaluacion.valor).toBe(28_500_000);
    expect(f.flujo.estado).toBe("Pagada");
    expect(f.flujo.girado).toBe(19_950_000);
    expect(d.cuadre.total.pagado - antes).toBe(19_950_000);
    expect(estado.decisiones.at(-1)!.nota).toBe("Girado COP 19.950.000, solo lo recibido · nota crédito pendiente por COP 8.550.000");
  });

  it("la bandeja de control interno trae los repartos por revisar y los aportes sin respaldo", async () => {
    const { pendientesControl } = await import("@/lib/demo/resumen");
    const d = calcular(ESTADO_INICIAL);
    const filas = pendientesControl(d, ESTADO_INICIAL, "ci-1");
    const c01 = filas.find((x) => x.clave === "C01-rep")!;
    expect(c01).toMatchObject({ titulo: "Reparto entre rubros por revisar", enlace: "/presupuesto/repartos#historial-repartos", accion: "Revisar" });
    expect(filas.find((x) => x.clave === "M04-resp")).toMatchObject({ titulo: "Aporte sin respaldo por verificar", enlace: "/movimientos/M04", accion: "Verificar" });
    // Revisado el reparto, sale de la bandeja.
    const { estado } = reconstruir([ev({ tipo: "revisar_reparto", id: "C01", quien: "ci-1", nota: "Visto" })]);
    expect(pendientesControl(calcular(estado), estado, "ci-1").some((x) => x.clave === "C01-rep")).toBe(false);
    // Quien aplicó el reparto lo ve, pero no se le ofrece revisarlo.
    expect(pendientesControl(d, ESTADO_INICIAL, "coord-1").find((x) => x.clave === "C01-rep")!.accion).toBe("Ver");
  });

  it("pagos no puede poner la primera firma", () => {
    const r = aplicarEvento(ESTADO_INICIAL, firma2);
    expect(r).toEqual({ ok: false, error: "La primera firma es de control interno." });
  });

  it("un usuario que no es de la demo no decide nada", () => {
    const r = aplicarEvento(ESTADO_INICIAL, { ...firma1, quien: "intruso" });
    expect(r.ok).toBe(false);
  });

  it("solo la coordinadora asigna, y la asignación nueva toma el id siguiente", () => {
    const solicitud = { fecha: "2026-10-27", rubro: "Salud", proveedor: "P06", monto: 10_000_000, municipio: "Pereira", fuente: "M02" };
    expect(aplicarEvento(ESTADO_INICIAL, ev({ tipo: "asignar", quien: "ci-1", solicitud })).ok).toBe(false);
    const r = aplicarEvento(ESTADO_INICIAL, ev({ tipo: "asignar", quien: "coord-1", solicitud }));
    expect(r.ok && r.id).toBe("A20");
  });

  it("cada contratista carga solo sus facturas y con su NIT", () => {
    const factura = {
      fecha: "2026-10-27", proveedor: "P06", nit: "999100006", numero: "SM-1001", rubro: "Salud", item: "R09", cantidad: 10,
      precioUnitario: 120_000, municipio: "Cali", entidad: "UNGRD (coordinador)", cufe: "cufe-prueba", asignacion: "A06",
    };
    expect(aplicarEvento(ESTADO_INICIAL, ev({ tipo: "cargar_factura", quien: "contratista-P06", existeEnDian: true, factura: { ...factura, proveedor: "P01" } })).ok).toBe(false);
    expect(aplicarEvento(ESTADO_INICIAL, ev({ tipo: "cargar_factura", quien: "contratista-P06", existeEnDian: true, factura: { ...factura, nit: "999100001" } })).ok).toBe(false);
    const r = aplicarEvento(ESTADO_INICIAL, ev({ tipo: "cargar_factura", quien: "contratista-P06", existeEnDian: false, factura }));
    expect(r.ok && r.id).toBe("F36");
    const f = calcular((r as { estado: typeof ESTADO_INICIAL }).estado).facturas.find((x) => x.id === "F36")!;
    expect(f.evaluacion.alertas.noExisteDian).toBe(true);
    expect(f.flujo.estado).toBe("Retenida");
  });

  it("la factura cobra una asignación del proveedor que comprometió plata; rubro y municipio salen de ella", () => {
    const factura = {
      fecha: "2026-10-27", proveedor: "P06", nit: "999100006", numero: "SM-2001", rubro: "Alimentación", item: "R09", cantidad: 10,
      precioUnitario: 120_000, municipio: "Leticia", entidad: "UNGRD (coordinador)", cufe: "cufe-a",
    };
    const cargar = (f: Record<string, unknown>) => aplicarEvento(ESTADO_INICIAL, ev({ tipo: "cargar_factura", quien: "contratista-P06", existeEnDian: true, factura: { ...factura, ...f } as typeof factura }));
    expect(cargar({})).toEqual({ ok: false, error: "Elige la asignación que cobra esta factura." });
    expect(cargar({ asignacion: "A99" })).toEqual({ ok: false, error: "Elige la asignación que cobra esta factura." });
    expect(cargar({ asignacion: "A01" })).toEqual({ ok: false, error: "La asignación es de otro proveedor." });
    expect(cargar({ asignacion: "A11" })).toEqual({ ok: false, error: "La asignación A11 no comprometió plata (Bloqueada): no se puede facturar contra ella." });
    expect(cargar({ asignacion: "A06", item: "R01" })).toMatchObject({ ok: false });
    const r = cargar({ asignacion: "A06" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.estado.facturasNuevas[0]).toMatchObject({ asignacion: "A06", rubro: "Salud", municipio: "Cali" });
    // Rechazada la asignación, ya no se factura contra ella.
    const rech = aplicarEvento(ESTADO_INICIAL, ev({ tipo: "decidir_asignacion", id: "A06", quien: "ci-1", accion: "rechazar", nota: "Sancionado" }));
    if (!rech.ok) throw new Error(rech.error);
    expect(aplicarEvento(rech.estado, ev({ tipo: "cargar_factura", quien: "contratista-P06", existeEnDian: true, factura: { ...factura, asignacion: "A06" } }))).toEqual({
      ok: false, error: "La asignación A06 no comprometió plata (Rechazada): no se puede facturar contra ella.",
    });
  });

  it("no se paga una factura cuya asignación sigue En revisión; aprobada, sí", () => {
    const carga = ev({ tipo: "cargar_factura", quien: "contratista-P06", existeEnDian: true, factura: {
      fecha: "2026-10-27", proveedor: "P06", nit: "999100006", numero: "SM-3001", rubro: "Salud", item: "R09", cantidad: 10,
      precioUnitario: 120_000, municipio: "Cali", entidad: "UNGRD (coordinador)", cufe: "cufe-b", asignacion: "A06",
    } });
    // P06 está en rojo: la factura queda Retenida; se libera con dos firmas y llega a Para pago.
    const pasos = [
      carga,
      ev({ tipo: "factura", id: "F36", quien: "ci-1", accion: { tipo: "firmar_liberacion", justificacion: "Soporte revisado" } }),
      ev({ tipo: "factura", id: "F36", quien: "pagos-1", accion: { tipo: "firmar_liberacion", justificacion: "Cuenta verificada" } }),
    ];
    const pago = ev({ tipo: "factura", id: "F36", quien: "pagos-1", accion: { tipo: "pagar" } });
    const { estado, error } = reconstruir(pasos);
    expect(error).toBeNull();
    expect(aplicarEvento(estado, pago)).toEqual({ ok: false, error: "La asignación A06 está En revisión: control interno debe aprobarla antes de pagar esta factura." });
    const aprobada = reconstruir([...pasos, ev({ tipo: "decidir_asignacion", id: "A06", quien: "ci-1", accion: "aprobar", nota: "Sanción aclarada" }), pago]);
    expect(aprobada.error).toBeNull();
    expect(calcular(aprobada.estado).facturas.find((f) => f.id === "F36")!.flujo.estado).toBe("Pagada");
  });

  it("la entrega se confirma una vez, con las firmas del acta, y no pasa de lo facturado", () => {
    const d = calcular(ESTADO_INICIAL);
    const f = d.facturas.find((x) => !x.recibido)!;
    const firmas = { entrega: { nombre: " Delegado del proveedor ", trazo: "M10 20 L30 40" }, recibe: { nombre: "Líder del punto", trazo: "" } };
    const entrega = (x: Partial<{ cantidad: number; firmas: typeof firmas }> = {}) => ev({ tipo: "confirmar_entrega", id: f.id, quien: "revisor-1", cantidad: f.cantidad, observacion: "", firmas, ...x });
    expect(aplicarEvento(ESTADO_INICIAL, entrega({ cantidad: f.cantidad + 1 })).ok).toBe(false);
    // Sin el nombre de quien entrega o de quien recibe no hay constancia.
    const sinFirma = "El acta necesita tres firmas: además de la tuya, falta la del representante del proveedor o la de quien recibe.";
    expect(aplicarEvento(ESTADO_INICIAL, entrega({ firmas: { ...firmas, entrega: { nombre: "  ", trazo: "M1 1" } } }))).toEqual({ ok: false, error: sinFirma });
    expect(aplicarEvento(ESTADO_INICIAL, entrega({ firmas: { ...firmas, recibe: { nombre: "", trazo: "" } } }))).toEqual({ ok: false, error: sinFirma });
    const r = aplicarEvento(ESTADO_INICIAL, entrega());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.estado.entregas[f.id].firmas).toEqual({ entrega: { nombre: "Delegado del proveedor", trazo: "M10 20 L30 40" }, recibe: { nombre: "Líder del punto", trazo: "" } });
    expect(r.estado.decisiones.at(-1)!.nota).toContain("3 firmas: revisor, Delegado del proveedor (proveedor) y Líder del punto (comunidad)");
    expect(aplicarEvento(r.estado, entrega()).ok).toBe(false);
  });

  it("el trazo de una firma solo admite un camino de puntos, y el servidor rechaza una entrega sin firmas", () => {
    const base = { tipo: "confirmar_entrega", id: "F31", quien: "revisor-1", cuando: T0, cantidad: 1, observacion: "" };
    const firma = (trazo: string) => ({ entrega: { nombre: "A", trazo }, recibe: { nombre: "B", trazo: "" } });
    expect(esquemaEvento.safeParse({ ...base, firmas: firma("M10 20 L30 40") }).success).toBe(true);
    expect(esquemaEvento.safeParse({ ...base, firmas: firma("<script>") }).success).toBe(false);
    expect(esquemaEvento.safeParse({ ...base, firmas: firma("M1 1 ".repeat(900)) }).success).toBe(false);
    expect(esquemaEvento.safeParse(base).success).toBe(false);
  });
});

describe("registro en el servidor", () => {
  const ahora = new Date(T0);

  it("guarda un evento válido en la posición siguiente", async () => {
    const repo = repositorioEnMemoria();
    const r = await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: firma1 }, ahora);
    expect(r).toEqual({ estado: 200, cuerpo: { ok: true, id: "F08", posicion: 0 } });
    expect(repo.filas[0]).toMatchObject({ corrida: CORRIDA, posicion: 0, objeto: "factura", objeto_id: "F08", accion: "liberar:firma_1", quien: "ci-1" });
  });

  it("vuelve a aplicar las reglas: no guarda lo que el motor rechaza", async () => {
    const repo = repositorioEnMemoria();
    const r = await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: firma2 }, ahora);
    expect(r.estado).toBe(422);
    expect(repo.filas).toHaveLength(0);
  });

  it("si otra pestaña escribió antes, responde 409 con lo guardado", async () => {
    const repo = repositorioEnMemoria();
    await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: firma1 }, ahora);
    const r = await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: firma1 }, ahora);
    expect(r.estado).toBe(409);
    expect(r.cuerpo.ok === false && r.cuerpo.eventos).toHaveLength(1);
  });

  it("rechaza corridas, posiciones y eventos con forma inválida", async () => {
    const repo = repositorioEnMemoria();
    expect((await registrarEvento(repo, { corrida: "x", posicion: 0, evento: firma1 }, ahora)).estado).toBe(400);
    expect((await registrarEvento(repo, { corrida: CORRIDA, posicion: -1, evento: firma1 }, ahora)).estado).toBe(400);
    expect((await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: { ...firma1, tipo: "borrar" } }, ahora)).estado).toBe(400);
    expect((await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: { ...firma1, accion: { tipo: "firmar_liberacion", justificacion: "x".repeat(501) } } }, ahora)).estado).toBe(400);
    expect(repo.filas).toHaveLength(0);
  });

  it("si la hora del navegador está desfasada, usa la del servidor", async () => {
    const repo = repositorioEnMemoria();
    await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: { ...firma1, cuando: "2020-01-01T00:00:00.000Z" } }, ahora);
    expect(repo.filas[0].cuando).toBe(T0);
  });

  it("la columna quien es quien ejecutó el evento (la firma 2 la pone pagos)", async () => {
    const repo = repositorioEnMemoria();
    await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: firma1 }, ahora);
    await registrarEvento(repo, { corrida: CORRIDA, posicion: 1, evento: firma2 }, ahora);
    expect(repo.filas.map((f) => [f.accion, f.quien])).toEqual([["liberar:firma_1", "ci-1"], ["liberar", "pagos-1"]]);
  });

  it("las corridas no se mezclan", async () => {
    const repo = repositorioEnMemoria();
    await registrarEvento(repo, { corrida: CORRIDA, posicion: 0, evento: firma1 }, ahora);
    const otra = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
    expect((await registrarEvento(repo, { corrida: otra, posicion: 0, evento: firma2 }, ahora)).estado).toBe(422);
    expect((await registrarEvento(repo, { corrida: CORRIDA, posicion: 1, evento: firma2 }, ahora)).estado).toBe(200);
  });
});
