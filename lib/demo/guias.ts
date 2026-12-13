// Guía de cada vista: qué se ve en ella y qué puede hacer cada rol. Se muestra una sola vez por vista y por rol
// (components/guia.tsx). El texto sigue la separación de funciones de docs/03-logica-de-negocio.md §7.
import type { Rol } from "@/lib/reglas";

/** «sin_rol»: quien no ha entrado con un rol (o la ciudadanía). «otro»: cualquier rol que no tenga texto propio. */
export type QuienGuia = Rol | "sin_rol" | "otro";

export interface Guia {
  /** Completa la frase «En esta vista puedes ver…». */
  ver: string;
  /** Completa la frase «Como <rol>, puedes…» (o «Sin entrar con un rol, puedes…»). */
  hacer: Partial<Record<QuienGuia, string>>;
}

const SOLO_CONSULTA = "consultar todo sin cambiar nada: las decisiones de esta vista las toma otro rol, para que nadie haga y apruebe lo mismo.";
const ENTRA = "mirar. Para actuar, entra con un rol desde el selector de arriba a la derecha.";

export const GUIAS: Record<string, Guia> = {
  "/": {
    ver: "de qué se trata Centinela: la emergencia que se atiende, un caso real de la demo, el semáforo de las facturas y el recorrido de un peso en seis controles",
    hacer: {
      sin_rol: "ver la emergencia en 20 segundos o entrar con un rol (coordinadora, control interno, pagos, contratista o revisor) para usar la plataforma.",
      otro: "volver a tu trabajo con «Entrar con un rol», ver la simulación o abrir el tablero público.",
    },
  },
  "/coordinadora": {
    ver: "lo que te toca hoy, ordenado por riesgo: los rubros en alerta o bloqueados y las últimas asignaciones que Centinela frenó",
    hacer: { coordinadora: "crear una asignación con «Nueva asignación»: Centinela revisa el tope del rubro, el municipio, el límite del proveedor y el aporte que la paga antes de comprometer. Las asignaciones a un proveedor en rojo las decide control interno, no tú." },
  },
  "/pendientes": {
    ver: "las alertas que esperan tu decisión, de la más grave a la menos grave: facturas retenidas o en revisión, asignaciones en revisión, aportes por verificar y cambios de porcentaje por revisar",
    hacer: { control_interno: "abrir cada alerta para ver por qué salió y decidir: aprobar con nota, pedir soporte, rechazar o activar la vía urgente. Todo queda en la traza, y no puedes decidir sobre lo que tú mismo cargaste o activaste." },
  },
  "/pagos": {
    ver: "las liberaciones que esperan tu segunda firma y las facturas que pasaron las reglas y están para pago",
    hacer: { pagos: "poner la segunda firma a lo que control interno liberó y registrar el pago de lo que está para pago. Cada pago queda en el historial y cambia el tablero público." },
  },
  "/control": {
    ver: "cómo va el fondo completo: disponible, comprometido y saldo, el presupuesto de cada rubro contra su tope y la trazabilidad de cada gasto",
    hacer: { coordinadora: "seguir el gasto y saltar a lo que necesita atención.", control_interno: "seguir el gasto y abrir lo que está retenido para revisarlo.", pagos: "ver qué está para pago y qué sigue frenado.", otro: SOLO_CONSULTA },
  },
  "/presupuesto": {
    ver: "el cuadre del fondo, cada rubro contra su tope y las entradas y salidas en orden. Para reasignar entre rubros hay una subsección propia en el menú",
    hacer: {
      coordinadora: "seguir cada rubro contra su tope y, en «Reasignar entre rubros», pasar puntos de uno a otro.",
      control_interno: "seguir cada rubro y, en «Reasignar entre rubros», revisar los cambios de porcentaje.",
      operador: "seguir cada rubro y, en «Reasignar entre rubros», revisar los cambios de porcentaje.",
      otro: SOLO_CONSULTA,
    },
  },
  "/presupuesto/repartos": {
    ver: "cómo se reparte el fondo entre los rubros y el historial de cada cambio de porcentaje, con quién lo aplicó y quién lo revisó",
    hacer: {
      coordinadora: "pasar puntos de un rubro a otro, con justificación: aplica al instante y otra persona lo revisa después.",
      control_interno: "revisar los cambios de porcentaje que hizo la coordinadora. Quien aplicó un cambio no lo revisa.",
      operador: "revisar los cambios de porcentaje que hizo la coordinadora. Quien aplicó un cambio no lo revisa.",
      otro: "consultar los repartos sin cambiar nada: los decide la coordinadora y los revisa otra persona.",
    },
  },
  "/movimientos": {
    ver: "cada entrada y salida de plata del fondo, con su respaldo, y cómo cambia el tope de cada rubro",
    hacer: { coordinadora: "registrar una entrada o una salida. Un aporte no suma al presupuesto hasta que otra persona verifique su respaldo.", control_interno: "abrir un aporte y verificar su respaldo con el soporte.", operador: "abrir un aporte y verificar su respaldo con el soporte.", otro: SOLO_CONSULTA },
  },
  "/movimientos/[id]": {
    ver: "los datos de un movimiento, su respaldo, su traza y qué se pagó con ese aporte",
    hacer: { control_interno: "verificar el respaldo, si no fuiste tú quien registró el aporte.", operador: "verificar el respaldo, si no fuiste tú quien registró el aporte.", coordinadora: "seguir el movimiento: su respaldo lo verifica control interno o el operador.", otro: SOLO_CONSULTA },
  },
  "/asignaciones": {
    ver: "cada compromiso con un proveedor y lo que dijo Centinela: aprobada, en revisión o bloqueada, con el motivo",
    hacer: { coordinadora: "crear una asignación nueva y ver al instante si cabe en el tope, el límite del proveedor y el aporte.", control_interno: "abrir las que están en revisión y decidirlas.", otro: SOLO_CONSULTA },
  },
  "/asignaciones/[id]": {
    ver: "qué se comprometió, por qué Centinela la dejó así, las facturas de ese proveedor y la traza",
    hacer: { control_interno: "aprobar o rechazar la asignación si está en revisión. No la decide quien la creó.", coordinadora: "seguir su estado: si está en revisión, la decide control interno.", otro: SOLO_CONSULTA },
  },
  "/facturas": {
    ver: "todas las facturas con su semáforo, su puntaje y su estado, para buscar, filtrar y ordenar",
    hacer: { control_interno: "abrir las retenidas o en revisión y decidirlas.", pagos: "abrir las que están para pago y registrarlas.", coordinadora: "seguir el estado de cada factura.", otro: SOLO_CONSULTA },
  },
  "/facturas/[id]": {
    ver: "el expediente de una factura: la verificación paso a paso, el hallazgo, la decisión y el historial",
    hacer: {
      control_interno: "aprobar con nota, pedir soporte, rechazar o activar la vía urgente con justificación pública.",
      pagos: "poner la segunda firma y registrar el pago cuando le toque a pagos.",
      contratista: "ver en qué va tu factura y qué soporte falta, si quedó retenida.",
      otro: SOLO_CONSULTA,
    },
  },
  "/proveedores": {
    ver: "cada proveedor con su semáforo, su límite y lo comprometido, y el panel para verificar un NIT real en fuentes oficiales",
    hacer: { coordinadora: "revisar a un proveedor antes de asignarle, y verificar un NIT real en el RUES y el SECOP.", control_interno: "revisar las alertas de cada proveedor y verificar un NIT real en el RUES y el SECOP.", otro: SOLO_CONSULTA },
  },
  "/proveedores/[id]": {
    ver: "la ficha del proveedor: su semáforo, cada regla con el dato y la fuente que la explica, su límite y sus asignaciones y facturas",
    hacer: { otro: "entender por qué el proveedor tiene ese semáforo antes de comprometer o pagar." },
  },
  "/inscripcion": {
    ver: "cómo se inscribe una empresa con su NIT y el estado de cada inscripción. Requisito: la empresa ya debe estar registrada como proveedor en el SECOP",
    hacer: {
      contratista: "inscribir tu empresa antes de ver tus facturas: escribes el NIT y un correo, miras qué dicen el SECOP y el RUES y vinculas tu usuario a la empresa.",
      coordinadora: "registrar un proveedor nuevo con su NIT: Centinela lo valida en las fuentes y lo deja con su semáforo y su límite.",
      control_interno: "registrar un proveedor nuevo con su NIT y revisar el semáforo con que queda cada inscripción.",
      otro: "seguir las inscripciones y su semáforo. Registran el contratista, la coordinadora y control interno.",
    },
  },
  "/contratista": {
    ver: "las facturas de tu empresa, en qué va cada una y qué la frena",
    hacer: { contratista: "cargar una factura con su número y su CUFE, seguir su estado y, si queda retenida, ver qué soporte falta." },
  },
  "/revisor": {
    ver: "las entregas que esperan tu confirmación en terreno. «Confirmar en el celular» las abre una por pantalla, como en terreno",
    hacer: { revisor: "contar lo que llegó y escribirlo antes de ver lo facturado (conteo a ciegas), y firmar el acta con el representante del proveedor y quien recibe por la comunidad. Si llegó menos, deja la observación: la factura pasa a revisión." },
  },
  "/revisor/historial": {
    ver: "lo que ya confirmaste: cada entrega con lo esperado, lo recibido, sus firmas y sus fotos",
    hacer: { revisor: "buscar y filtrar tus revisiones y abrir el detalle de cada una. Lo confirmado no se edita: queda como constancia.", otro: SOLO_CONSULTA },
  },
  "/revisor/[id]": {
    ver: "una entrega que confirmaste: lo que llegó, las tres firmas del acta, las fotos y qué pasó después con la factura",
    hacer: { revisor: "revisar el acta. Lo confirmado ya no se cambia: queda en la traza." },
  },
  "/mapa": {
    ver: "el epicentro y cada municipio de la muestra del Reporte 054, con el color de su gasto: retenidas, en revisión, al día o sin gasto. Abajo, la misma información en tabla",
    hacer: { otro: "filtrar los municipios, pulsar un marcador para ver lo comprometido, lo facturado y lo retenido, y ubicar en el mapa cualquier fila de la tabla.", sin_rol: "filtrar los municipios y pulsar un marcador para ver sus cifras, sin necesidad de registrarte." },
  },
  "/simulacion": {
    ver: "once semanas del fondo en veinte segundos: presupuesto, asignado, facturado y retenido, y el resultado que dio el motor a cada registro",
    hacer: { otro: "pausar, saltar al final o repetir. Aquí nadie decide: al terminar, vuelve a tu trabajo para actuar sobre lo retenido.", sin_rol: "pausar, saltar al final o repetir. Al terminar, entra con un rol desde arriba a la derecha para decidir sobre lo retenido." },
  },
  "/publico": {
    ver: "las mismas cifras del gobierno, sin datos personales: cómo va el fondo, en qué se gasta, a quién se le asigna y cómo va cada factura",
    hacer: { otro: "consultar y descargar los datos en CSV. Esta vista no deja cambiar nada.", sin_rol: "consultar y descargar los datos en CSV, sin registrarte." },
  },
  "/entrar": {
    ver: "los roles de la demostración, cada uno con lo que hace y cuántos pendientes tiene hoy",
    hacer: { otro: "cambiar de rol: cada uno abre en lo que tiene pendiente hoy.", sin_rol: "entrar con cualquier rol, sin contraseña. También puedes reiniciar la demo." },
  },
};

/** Tipo de dibujo de cada vista en la guía en pantalla completa (components/ilustraciones.tsx). */
export type TipoIlustracion = "portada" | "simulacion" | "mapa" | "bandeja" | "tablero" | "reparto" | "tabla" | "detalle" | "roles" | "celular";

/** Nombre y dibujo de cada vista con guía. «ejemplo» es la ruta que abre «Ir a esta vista» en un detalle. */
export const VISTAS: Record<string, { titulo: string; ilustracion: TipoIlustracion; ejemplo?: string }> = {
  "/": { titulo: "Portada", ilustracion: "portada" },
  "/simulacion": { titulo: "Simulación del sismo", ilustracion: "simulacion" },
  "/mapa": { titulo: "Mapa de la emergencia", ilustracion: "mapa" },
  "/coordinadora": { titulo: "Lo que tienes pendiente hoy", ilustracion: "bandeja" },
  "/pendientes": { titulo: "Lo que tienes pendiente hoy", ilustracion: "bandeja" },
  "/pagos": { titulo: "Lo que tienes pendiente hoy", ilustracion: "bandeja" },
  "/control": { titulo: "Control del gasto", ilustracion: "tablero" },
  "/presupuesto": { titulo: "Presupuesto", ilustracion: "tablero" },
  "/presupuesto/repartos": { titulo: "Reasignar entre rubros", ilustracion: "reparto" },
  "/movimientos": { titulo: "Movimientos del fondo", ilustracion: "tabla" },
  "/movimientos/[id]": { titulo: "Detalle de un movimiento", ilustracion: "detalle", ejemplo: "/movimientos/M05" },
  "/asignaciones": { titulo: "Asignaciones", ilustracion: "tabla" },
  "/asignaciones/[id]": { titulo: "Detalle de una asignación", ilustracion: "detalle", ejemplo: "/asignaciones/A19" },
  "/facturas": { titulo: "Facturas", ilustracion: "tabla" },
  "/facturas/[id]": { titulo: "Expediente de una factura", ilustracion: "detalle", ejemplo: "/facturas/F32" },
  "/proveedores": { titulo: "Proveedores", ilustracion: "tabla" },
  "/proveedores/[id]": { titulo: "Ficha de un proveedor", ilustracion: "detalle", ejemplo: "/proveedores/P06" },
  "/inscripcion": { titulo: "Inscripción de proveedores", ilustracion: "tabla" },
  "/contratista": { titulo: "Mis facturas", ilustracion: "bandeja" },
  "/revisor": { titulo: "Mis entregas", ilustracion: "celular" },
  "/revisor/historial": { titulo: "Historial de mis revisiones", ilustracion: "tabla" },
  "/revisor/[id]": { titulo: "Confirmar una entrega", ilustracion: "celular", ejemplo: "/revisor/F34" },
  "/publico": { titulo: "Tablero público", ilustracion: "tablero" },
  "/entrar": { titulo: "Entrar con un rol", ilustracion: "roles" },
};


/** La clave de la guía para una ruta: los detalles comparten la suya («/facturas/F08» → «/facturas/[id]»). */
/**
 * Vistas que llevan guía: las que piden operaciones a mano o cuestan explicar (13 dic 2026, a pedido del equipo).
 * Los tableros, las listas, los historiales y el mapa se leen solos y no la llevan.
 */
export const CON_GUIA = new Set([
  "/presupuesto/repartos", "/movimientos", "/movimientos/[id]", "/asignaciones", "/asignaciones/[id]",
  "/facturas/[id]", "/inscripcion", "/contratista", "/revisor", "/revisor/[id]",
]);

/** La guía de una ruta, si la vista la lleva. */
export function guiaDeRuta(ruta: string): string | null {
  const clave = claveGuia(ruta);
  return clave && CON_GUIA.has(clave) ? clave : null;
}

export function claveGuia(ruta: string): string | null {
  const partes = ruta.split("/").filter(Boolean);
  if (partes.length === 0) return GUIAS["/"] ? "/" : null;
  if (GUIAS[ruta]) return ruta;
  const clave = partes.length === 1 ? `/${partes[0]}` : `/${partes[0]}/[id]`;
  return GUIAS[clave] ? clave : null;
}

/** Lo que puede hacer quien mira la vista. */
export function hacerEnGuia(g: Guia, quien: QuienGuia): string {
  if (quien === "sin_rol") return g.hacer.sin_rol ?? ENTRA;
  return g.hacer[quien] ?? g.hacer.otro ?? SOLO_CONSULTA;
}

export const PREFIJO_GUIA = "centinela-guia-v1:";
export const llaveGuia = (clave: string, quien: QuienGuia) => `${PREFIJO_GUIA}${clave}:${quien}`;
