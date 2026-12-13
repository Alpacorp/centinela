// Tipos del motor de reglas. Fechas en ISO (AAAA-MM-DD), montos en pesos enteros,
// porcentajes en puntos básicos (1 % = 100).

export interface Parametros {
  fecha_emergencia: string;
  umbral_sobreprecio_bp: number;
  dias_recien_creado: number;
  tamano_atipico_bp: number;
  monto_aprobacion: number;
  partida_ventana_dias: number;
  partida_justo_bp: number;
  puntaje_rojo: number;
  w_repetida: number;
  w_rojo: number;
  w_partida: number;
  w_supera: number;
  w_constancia: number;
  w_sobreprecio_base: number;
  /** Tope de los puntos por sobreprecio (50 en la hoja). */
  w_sobreprecio_max: number;
  /** Puntos por cada punto porcentual de sobreprecio, en milésimas (500 = medio punto). */
  w_sobreprecio_por_punto_milesimas: number;
  alerta_bp: number;
  limite_base: number;
  tarde_dias: number;
  factor_tarde_bp: number;
  factor_local_bp: number;
  via_urgente_horas: number;
  bandeja_horas: number;
  duplicada_ventana_dias: number;
  w_actividad: number;
  w_parcial: number;
  w_duplicada: number;
  /** [nueva] No está en la hoja. */
  w_no_existe_dian: number;
  /** Tope del puntaje total (100). */
  puntaje_maximo: number;
  /** Cuántas alertas del proveedor lo ponen en rojo (2); una sola es amarillo. */
  alertas_rojo_proveedor: number;
  /** Cuántas facturas justo debajo del monto de aprobación, en la ventana, forman una compra partida (2). */
  partida_min_facturas: number;
}

export interface Movimiento {
  id: string;
  fecha: string;
  tipo: "Entrada" | "Salida";
  monto: number;
  actor: string;
  tipoActor: "Público" | "Cooperación" | "Privado";
  respaldoVerificado: boolean;
  /** null = libre; si no, el único rubro que financia. */
  destino: string | null;
  /** Para salidas: de qué aporte se descuenta. */
  descuentaDe: string | null;
}

export interface CambioPorcentaje {
  id: string;
  fecha: string;
  cede: string;
  recibe: string;
  puntosBp: number;
}

export interface Rubro {
  nombre: string;
  porcentajeInicialBp: number;
}

export interface Proveedor {
  id: string;
  /** Razón social (ficticia en la demo). */
  nombre?: string;
  nit: string;
  fechaMatricula: string;
  ultimoAnoRenovado: number;
  contratosPrevios: number;
  sanciones: number;
  representanteServidor: boolean;
  ingresos: number;
  ciiu: string;
  rutActivo: boolean;
  beneficiariosFinales: boolean;
  inscripcion: string;
  zonaAfectada: boolean;
}

export interface PrecioReferencia {
  codigo: string;
  item: string;
  unidad: string;
  rubro: string;
  precio: number;
  ciiu: string[];
}

export interface Municipio {
  divipola: string;
  nombre: string;
  departamento: string;
  enReporte054: boolean;
}

export interface SolicitudAsignacion {
  id: string;
  fecha: string;
  rubro: string;
  proveedor: string;
  monto: number;
  municipio: string;
  fuente: string;
  item?: string;
  cantidad?: number;
  precioUnitario?: number;
}

export interface FacturaEntrada {
  id: string;
  fecha: string;
  proveedor: string;
  nit: string;
  numero: string;
  rubro: string;
  item: string;
  cantidad: number;
  precioUnitario: number;
  municipio: string;
  entidad: string;
  recibido: boolean;
  cantidadRecibida: number | null;
  cufe: string;
  /** La asignación (orden de compra) que cobra. Las facturas de la hoja no la traen; las que se cargan en la aplicación, siempre. */
  asignacion?: string;
}

export type Semaforo = "Verde" | "Amarillo" | "Rojo";
export type SemaforoFactura = "Verde" | "Ámbar" | "Rojo";
export type EstadoFactura = "Para pago" | "En revisión" | "Retenida";
export type DecisionAsignacion = "Aprobada" | "En revisión" | "Bloqueada";
export type EstadoRubro = "Abierto" | "En alerta" | "Bloqueado" | "Sobrecomprometido";
