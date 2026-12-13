// Glosario de la plataforma: una frase por término, para quien entra por primera vez.
// Lo usa `Ayuda` (components/ayuda.tsx) y los encabezados de `TablaDatos`, que buscan aquí su título.
export const GLOSARIO = {
  asignacion: "El compromiso de plata del fondo con un proveedor, para un rubro y un municipio. Es la orden de compra: todavía no es un pago.",
  rubro: "Cada bolsa en que se reparte el fondo: salud, albergue, alimentación… Cada rubro tiene un tope que no se puede pasar.",
  tope: "Lo máximo que se puede comprometer en un rubro: un porcentaje de la plata disponible del fondo.",
  comprometido: "Plata ya reservada en asignaciones aprobadas o en revisión. Todavía no se ha pagado, pero ya no está libre.",
  aporte: "Cada entrada de plata al fondo: Nación, cooperación o privados. Unos aportes son de uso libre y otros solo sirven para un rubro.",
  proveedor: "La empresa a la que se le compra. Centinela la consulta en fuentes oficiales antes de comprometer plata con ella.",
  semaforo: "Resumen de las alertas del proveedor en fuentes oficiales. Verde: sin alertas. Amarillo: algo para mirar. Rojo: revisar antes de comprometer o pagar.",
  limite: "Lo máximo que puede concentrar un solo proveedor en la emergencia. Evita que toda la plata quede en una empresa.",
  municipio: "Dónde se va a entregar lo comprado. La emergencia solo cubre los municipios afectados que lista el Reporte 054 de la UNGRD.",
  reporte054: "Informe de la UNGRD con los municipios afectados. La emergencia solo cubre esos municipios. En la demo la lista es una muestra simulada.",
  comprobacion: "Cada pregunta que Centinela responde sola, con datos, antes de dejar comprometer la plata. Nadie la llena a mano.",
  queEvita: "El problema que esa comprobación impide. Es la razón de ser de la regla.",
  resultado: "Pasa: no hay problema. No pasa: la asignación queda bloqueada y no compromete plata.",
  dato: "La cifra o el hecho con que Centinela decidió. Así cualquiera puede comprobar el resultado.",
  decision: "En qué quedó. Aprobada: reservó la plata. En revisión: la decide control interno. Bloqueada: no pasó la revisión y no reservó nada. Rechazada: control interno la negó y la plata se liberó.",
  porQue: "El motivo de la decisión, en una frase, con sus cifras.",
  monto: "Cuánta plata se compromete, en pesos colombianos.",
  factura: "El cobro del proveedor por lo que entregó. Se revisa antes de pagarla.",
  riesgo: "Puntos que suman las reglas que marcaron la factura. Más puntos, más motivos para revisarla antes de pagar.",
  estadoFactura: "En qué va la factura. Retenida: una regla la frenó y necesita dos firmas. En revisión: falta un dato o una entrega. Para pago: pasó todo. Pagada: ya se giró.",
  alertas: "Señales que piden revisar. Una alerta no es una acusación: dice qué mirar y con qué dato.",
  soportes: "Lo que respalda el gasto. Son cuatro: un proveedor validado, un rubro aprobado (una asignación aprobada), una factura que existe en la DIAN y un recibido confirmado en terreno.",
  firmas: "Quiénes deben aprobar. Lo retenido necesita dos personas distintas: control interno y pagos.",
  entrega: "Lo que el revisor en terreno confirmó que llegó. Sin entrega confirmada, la factura no pasa a pago.",
  esperado: "La cantidad de la orden (la asignación), si la trae. Si no, el revisor cuenta a ciegas y después su conteo se compara con lo facturado.",
  recibido: "La cantidad que el revisor contó en terreno.",
  girado: "Plata que ya salió del fondo hacia el proveedor.",
} as const;
export type Termino = keyof typeof GLOSARIO;

/** Encabezados de tabla que traen ayuda sin pedirla: se busca por el título de la columna. */
export const AYUDA_POR_TITULO: Record<string, Termino> = {
  Rubro: "rubro", Proveedor: "proveedor", "Semáforo": "semaforo", "Límite": "limite", Comprometido: "comprometido",
  Riesgo: "riesgo", Estado: "estadoFactura", Alertas: "alertas", Soportes: "soportes", Firmas: "firmas",
  "Decisión": "decision", Esperado: "esperado", Recibido: "recibido", Entrega: "entrega", "Asignación": "asignacion",
  Asignado: "comprometido", Pagado: "girado",
};
