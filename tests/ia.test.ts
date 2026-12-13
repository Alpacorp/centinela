import { describe, expect, it } from "vitest";
import { semilla } from "./cargar";
import { itemsPermitidos, limpiarDescripcion, promptItem, promptResumen, validarResumen, validarSugerencia, LARGO_MAXIMO_DESCRIPCION } from "../lib/ia/textos";

const salud = itemsPermitidos(semilla.precios, "Salud");

describe("IA: sugerencia del ítem de referencia", () => {
  it("solo ofrece los ítems del rubro de la asignación", () => {
    expect(salud.map((p) => p.codigo)).toEqual(["R09", "R10"]);
    const prompt = promptItem("botiquín primeros auxilios", salud);
    expect(prompt).toContain("R09: Botiquín tipo A");
    expect(prompt).not.toContain("R01");
    expect(prompt).toContain("<descripcion>botiquín primeros auxilios</descripcion>");
  });
  it("pide exactamente esto, con las reglas de no sugerir si no hay claridad", () => {
    expect(promptItem("kit", salud.slice(0, 1))).toBe([
      "Una factura electrónica de una compra de emergencia trae esta descripción en su línea:",
      "<descripcion>kit</descripcion>",
      "Elige el ítem de la lista de precios de referencia que corresponde a esa descripción.",
      "Si ninguno corresponde con claridad, responde codigo null: es mejor no sugerir que sugerir mal, porque el precio de referencia define si hay sobreprecio.",
      "El motivo va en español de Colombia, en una frase corta, sin calificar al proveedor.",
      `<lista>\nR09: ${salud[0].item} (${salud[0].unidad})\n</lista>`,
    ].join("\n\n"));
  });
  it("acepta un código de la lista y descarta uno de otro rubro o inventado", () => {
    expect(validarSugerencia({ codigo: "R09", motivo: " Es un botiquín. " }, salud)).toEqual({ codigo: "R09", motivo: "Es un botiquín." });
    expect(validarSugerencia({ codigo: "R01", motivo: "Carpa" }, salud)).toEqual({ codigo: null, motivo: "Carpa" });
    expect(validarSugerencia({ codigo: "R99", motivo: "" }, salud).codigo).toBeNull();
    expect(validarSugerencia({ codigo: null, motivo: "" }, salud)).toEqual({ codigo: null, motivo: "Ningún ítem de la lista corresponde con claridad. Elígelo a mano." });
    expect(validarSugerencia(null, salud)).toEqual({ codigo: null, motivo: "La IA no respondió. Elige el ítem de la lista." });
    expect(validarSugerencia({ codigo: "R10", motivo: "x".repeat(500) }, salud).motivo.length).toBe(200);
  });
  it("limpia la descripción y le pone un largo máximo", () => {
    expect(limpiarDescripcion("  colchoneta\n espuma   1,90 m ")).toBe("colchoneta espuma 1,90 m");
    expect(limpiarDescripcion("a".repeat(1000)).length).toBe(LARGO_MAXIMO_DESCRIPCION);
  });
});

describe("IA: resumen del expediente", () => {
  const datos = { estado: "Retenida", puntaje: 75, explicacion: "proveedor en rojo +50, sin constancia +25", alertas: [{ nombre: "Sin constancia", encontrado: "No hay evento 032", falta: "El recibido" }] };
  it("se pide solo con lo que calculó el motor y prohíbe acusar", () => {
    const p = promptResumen(datos);
    expect(p).toContain("Puntaje de riesgo: 75 de 100");
    expect(p).toContain("- Sin constancia. Se encontró: No hay evento 032. Falta: El recibido");
    expect(p).toContain("nunca «fraude» ni «corrupción»");
    expect(promptResumen({ ...datos, alertas: [] })).toContain("- Ninguna");
  });
  it("el texto completo del pedido de resumen", () => {
    expect(promptResumen(datos)).toBe([
      "Eres el asistente de control interno de un fondo de emergencia. Resume en dos frases, para quien decide si se paga una factura:",
      "qué alertas se dispararon y qué hace falta para resolverlas.",
      "Usa solo los datos de abajo, no inventes cifras ni hechos. Escribe en español de Colombia, sin viñetas.",
      "Di «revisar», nunca «fraude» ni «corrupción»: una alerta no es una acusación.",
      "<expediente>\nEstado: Retenida\nPuntaje de riesgo: 75 de 100\nExplicación del motor: proveedor en rojo +50, sin constancia +25\nAlertas:\n- Sin constancia. Se encontró: No hay evento 032. Falta: El recibido\n</expediente>",
    ].join("\n\n"));
  });
  it("descarta un resumen vacío o que acusa, y recorta el largo", () => {
    expect(validarResumen("  Falta el recibido.\n Revisar al proveedor. ")).toBe("Falta el recibido. Revisar al proveedor.");
    expect(validarResumen("Posible fraude del proveedor")).toBeNull();
    expect(validarResumen("hay CORRUPCIÓN")).toBeNull();
    expect(validarResumen("   ")).toBeNull();
    expect(validarResumen(null)).toBeNull();
    expect(validarResumen("a".repeat(900))!.length).toBe(600);
    expect(validarResumen("Revisar corrupcion de datos")).toBeNull();
  });
});
