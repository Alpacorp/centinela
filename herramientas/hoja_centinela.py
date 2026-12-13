"""Genera la hoja de datos de demo de Centinela (antes Lupa Previa) (reto 03, GovTech Hackathon 2026).

Uso: python3 -I hoja_centinela.py <sismo.json> <salida.xlsx> <esperado.json> [--publica]

Con --publica no se crea la pestaña «NITs reales SECOP» (empresas reales): es la versión que va al repositorio.

Los 32 casos originales (F01 a F32, A01 a A13) no cambian. Las reglas nuevas del reto oficial y del tablero
del equipo (actores, cambios de porcentaje, límite por proveedor, CIIU, RUT y beneficiarios finales, Reporte 054,
entrega parcial y compra duplicada entre actores) tienen sus propios casos: F33 a F35, A14 a A17, M04 y C01. La fuente de la plata (destino de cada aporte,
fuente de cada asignación y saldo por movimiento) se prueba con M05, A18 y A19.
"""
import json
import sys
from datetime import date

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

SISMO, SALIDA, ESPERADO = sys.argv[1], sys.argv[2], sys.argv[3]
PUBLICA = "--publica" in sys.argv[4:]

F = "Arial"
H_FONT = Font(name=F, bold=True, color="FFFFFF")
H_FILL = PatternFill("solid", fgColor="1F3A5F")
INPUT = Font(name=F, color="0000FF")
LINK = Font(name=F, color="008000")
CALC = Font(name=F, color="000000")
BOLD = Font(name=F, bold=True)
TITLE = Font(name=F, bold=True, size=14)
YELLOW = PatternFill("solid", fgColor="FFFF00")
THIN = Side(style="thin", color="BFBFBF")
BOX = Border(top=THIN, bottom=THIN, left=THIN, right=THIN)
COP = '#,##0;(#,##0);"-"'
PCT = '0.0%;(0.0%);"-"'
DATE = "yyyy-mm-dd"
WRAP = Alignment(wrap_text=True, vertical="top")

wb = Workbook()


def header(ws, row, names, widths=None):
    for i, n in enumerate(names, 1):
        c = ws.cell(row=row, column=i, value=n)
        c.font, c.fill, c.alignment, c.border = H_FONT, H_FILL, Alignment(wrap_text=True, vertical="center"), BOX
    if widths:
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = ws.cell(row=row + 1, column=1)


def put(ws, row, col, value, font=CALC, fmt=None, fill=None):
    c = ws.cell(row=row, column=col, value=value)
    c.font, c.border = font, BOX
    if fmt:
        c.number_format = fmt
    if fill:
        c.fill = fill
    return c


def cols(names):
    """Devuelve {nombre: letra} para un encabezado."""
    return {n: get_column_letter(i) for i, n in enumerate(names, 1)}


# ---------------------------------------------------------------- Léeme
ws = wb.active
ws.title = "Léeme"
ws.column_dimensions["A"].width = 110
lines = [
    ("Centinela: datos de ejemplo para la demo (reto 03 Reconstrucción, GovTech Hackathon 2026)", TITLE),
    ("Preparado el 10 de diciembre de 2026; adaptado a Centinela (antes Lupa Previa) el 11 de diciembre.", CALC),
    ("", CALC),
    ("Para qué sirve", BOLD),
    ("1. Es la especificación funcional de las reglas: el equipo puede copiar la lógica de cada fórmula en la aplicación.", CALC),
    ("2. Son los datos que se cargan en la demo del video.", CALC),
    ("3. Es el examen de la aplicación: la columna «Resultado esperado» de Facturas dice qué alertas debe levantar cada factura.", CALC),
    ("", CALC),
    ("Hojas", BOLD),
    ("Parámetros: fecha de la emergencia, umbrales de las alertas, límite por proveedor y puntos de cada alerta. Se pueden cambiar.", CALC),
    ("Movimientos: aportes y salidas de cada actor. Los actores públicos registran su compromiso de forma obligatoria y los privados de forma voluntaria. Solo cuenta en el presupuesto lo que tiene respaldo verificado. Cada aporte es libre o tiene destino (un solo rubro); cada salida dice de qué aporte se descuenta. Las columnas finales dicen cuánto se ha asignado con cada aporte y cuánto le queda: así se sabe de dónde salió la plata.", CALC),
    ("Cambios de porcentaje: cada reasignación entre rubros, con fecha, justificación y quién la aplicó. Para no frenar compras urgentes, el cambio aplica con una firma y una segunda persona lo revisa después.", CALC),
    ("Rubros: porcentaje inicial, cambios, porcentaje vigente, tope, comprometido, facturado y estado (Abierto, En alerta desde el 90 %, Bloqueado, Sobrecomprometido).", CALC),
    ("Asignaciones: cada solicitud pasa cinco revisiones. 1) ¿Cabe en el tope del rubro en su fecha? 2) ¿El municipio está en el Reporte 054? 3) ¿Cabe en el límite del proveedor? 4) ¿La fuente (el aporte que la paga) ya llegó, permite el rubro y tiene saldo? Si alguna falla, se bloquea. 5) Si el proveedor está en rojo, queda En revisión y no se aprueba sola. La fuente la propone la aplicación por orden de llegada: el aporte libre más antiguo con saldo.", CALC),
    ("Proveedores: proveedores ficticios con los datos que traería Croma (RUES, SECOP, SIGEP) y los simulados (RUT y beneficiarios finales), su límite y su semáforo. Quien se inscribe tarde queda con un límite menor; el proveedor de la zona afectada, con uno mayor.", CALC),
    ("Precios de referencia: precio por ítem contra el que se mide el sobreprecio, y las actividades CIIU que corresponden a cada ítem.", CALC),
    ("Municipios: muestra simulada de municipios con su código DIVIPOLA y si están en el Reporte Situacional 054 de la UNGRD.", CALC),
    ("Facturas: 35 facturas con errores sembrados, sus alertas, un puntaje de riesgo de 0 a 100 que explica de dónde sale cada punto, y su semáforo: verde pasa a pago, ámbar va a revisión y rojo se retiene. Las 32 primeras son la base original; F33 a F35 prueban las reglas nuevas.", CALC),
    ("Factura electrónica: en Colombia cada factura tiene un CUFE (código único) en la DIAN. Con el CUFE y el NIT, Croma confirma que la factura existe, su valor, si el comprador registró el recibido (evento 032) y quién es su tenedor legítimo. En esta hoja los CUFE son ficticios.", CALC),
    ("Ejemplos: los casos de recálculo de topes, reasignación, actores, límites y fuente de la plata que conviene mostrar en el video.", CALC),
    ("NITs reales SECOP: proveedores reales de contratos del sismo, solo para probar en vivo la consulta a Croma. Quitar esta hoja antes de subir el archivo a un repositorio público.", CALC),
    ("", CALC),
    ("Colores", BOLD),
    ("Texto azul: dato de entrada que se puede cambiar. Fondo amarillo: parámetro clave. Texto negro: fórmula. Texto verde: dato traído de otra hoja.", CALC),
    ("", CALC),
    ("Importante", BOLD),
    ("Las facturas, asignaciones, proveedores, actores privados y precios de referencia son FICTICIOS. Los NIT de los proveedores ficticios empiezan por 999 para que no coincidan con empresas reales.", CALC),
    ("No se usan empresas reales en las facturas con errores: mostrar a una empresa real como sospechosa en un video público sería injusto y riesgoso.", CALC),
    ("La hoja «NITs reales SECOP» trae contratos públicos reales del sismo (SECOP II, datos.gov.co jbjy-vk9h, consulta del 9 de diciembre de 2026). Estar en esa lista no implica ninguna irregularidad.", CALC),
    ("Los precios de referencia son valores de ejemplo, no precios oficiales. En la versión real vendrían de SECOP II, del catálogo del instrumento de Atención a Emergencias de Colombia Compra Eficiente o de la tabla de la entidad.", CALC),
    ("La lista de municipios del Reporte 054 es una muestra simulada para la demo. La lista real sale del Reporte Situacional 054 de la UNGRD.", CALC),
]
if PUBLICA:
    lines = [x for x in lines if "NITs reales" not in x[0]]
for i, (t, f) in enumerate(lines, 1):
    c = ws.cell(row=i, column=1, value=t)
    c.font, c.alignment = f, Alignment(wrap_text=True, vertical="top")

# ---------------------------------------------------------------- Parámetros
wp = wb.create_sheet("Parámetros")
header(wp, 1, ["Parámetro", "Valor", "Qué hace"], [44, 16, 80])
params = [
    ("fecha", "Fecha de la emergencia", date(2026, 8, 10), DATE, "Fecha del sismo. Las alertas de proveedor se miden contra ella."),
    ("umbral", "Umbral de sobreprecio", 0.20, PCT, "Una factura tiene sobreprecio si su precio unitario supera el de referencia en más de este porcentaje."),
    ("dias", "Días para «recién creado»", 180, "0", "Un proveedor es recién creado si se matriculó menos de estos días antes de la emergencia, o después."),
    ("tam", "Tamaño atípico: asignado sobre ingresos", 1.00, PCT, "Alerta si lo asignado al proveedor supera este porcentaje de sus ingresos de un año declarados en el RUES. Se subió de 50 % a 100 % tras probar con proveedores reales (11 dic 2026); acordar el valor con el PNUD."),
    ("aprob", "Monto que exige aprobación (COP)", 20_000_000, COP, "Valor de ejemplo. Por encima de este monto una compra necesita aprobación adicional. Ajustarlo a las reglas de la entidad."),
    ("vent", "Compra partida: ventana (días)", 15, "0", "Se buscan facturas del mismo proveedor y rubro dentro de estos días."),
    ("justo", "Compra partida: «justo debajo» desde", 0.80, PCT, "Una factura está justo debajo del monto de aprobación si vale entre este porcentaje y el 100 % de ese monto. Dos o más así, que juntas lo superan, son una compra partida."),
    ("rojo", "Puntaje para semáforo rojo (desde)", 40, "0", "Puntaje 0: verde, pasa a pago. De 1 hasta este valor: ámbar, revisión humana. Desde este valor: rojo, se retiene."),
    ("w_rep", "Puntos: repetida", 50, "0", "Puntos que suma una factura repetida."),
    ("w_rojo", "Puntos: proveedor en rojo", 50, "0", "Puntos que suma una factura de un proveedor en rojo."),
    ("w_part", "Puntos: compra partida", 40, "0", "Puntos que suma una compra partida."),
    ("w_sup", "Puntos: supera lo asignado", 30, "0", "Puntos que suma una factura que pasa lo comprometido con el proveedor."),
    ("w_cons", "Puntos: sin constancia de recibido", 25, "0", "Puntos que suma una factura sin el recibido confirmado."),
    ("w_sobre", "Puntos: sobreprecio (base)", 20, "0", "Un sobreprecio suma esta base más medio punto por cada punto porcentual sobre el precio de referencia, hasta 50. Ejemplo: 30 % por encima suma 20 + 15 = 35."),
    ("alerta", "Alerta de uso del tope", 0.90, PCT, "Cuando lo comprometido llega a este porcentaje del tope, el rubro queda En alerta y se avisa a la coordinadora con una reasignación propuesta."),
    ("lim_base", "Límite base por proveedor (COP)", 200_000_000, COP, "Monto máximo que se puede comprometer con un proveedor antes de aplicar los factores. Valor de ejemplo; acordarlo con la entidad."),
    ("tarde_dias", "Inscripción tardía: días después de la emergencia", 30, "0", "Un proveedor que se inscribe en Centinela más de estos días después de la emergencia se considera tardío."),
    ("f_tarde", "Factor por inscripción tardía", 0.25, PCT, "El límite de un proveedor tardío se multiplica por este factor. El reto pide que quien se inscribe tarde quede con un monto máximo menor."),
    ("f_local", "Factor local (zona afectada)", 1.50, PCT, "El límite de un proveedor de la zona afectada se multiplica por este factor, para que la economía local no quede por fuera."),
    ("urg_h", "Vía urgente: horas para la revisión", 48, "0", "Lo vital se libera de inmediato por la vía urgente y otra persona de control interno lo revisa dentro de este plazo. Informativo: no cambia ningún caso de esta hoja."),
    ("bandeja_h", "Plazo de la bandeja de revisión (horas)", 48, "0", "Si nadie de control interno decide en este plazo, la alerta pasa a la siguiente persona de control interno. Informativo: no cambia ningún caso de esta hoja."),
    ("dup_dias", "Compra duplicada entre actores: ventana (días)", 30, "0", "Se buscan compras del mismo ítem, para el mismo municipio, hechas por otra entidad dentro de estos días."),
    ("w_ciiu", "Puntos: actividad no corresponde", 30, "0", "Puntos que suma una factura de un proveedor cuya actividad (CIIU) no corresponde con lo que vende."),
    ("w_parcial", "Puntos: entrega parcial", 40, "0", "Puntos que suma una factura cuyo recibido confirma menos cantidad que la facturada."),
    ("w_dup", "Puntos: compra duplicada entre actores", 30, "0", "Puntos que suma una factura cuando otra entidad ya compró el mismo ítem para el mismo municipio."),
]
P = {}
for i, (k, n, v, fmt, q) in enumerate(params, 2):
    put(wp, i, 1, n)
    put(wp, i, 2, v, INPUT, fmt, YELLOW)
    put(wp, i, 3, q).alignment = WRAP
    P[k] = f"Parámetros!$B${i}"

# ---------------------------------------------------------------- Movimientos
MCOL = ["ID", "Fecha", "Tipo", "Monto (COP)", "Motivo", "Cuenta en el presupuesto (COP)", "Actor", "Tipo de actor",
        "Registro", "Respaldo verificado", "Destino", "Descuenta de", "Cuenta libre (COP)", "Asignado con este aporte (COP)",
        "Saldo sin asignar (COP)"]
MC = cols(MCOL)
wm = wb.create_sheet("Movimientos")
header(wm, 1, MCOL, [8, 12, 10, 18, 46, 22, 36, 14, 13, 12, 22, 11, 18, 18, 18])
movs = [
    ("M01", date(2026, 8, 12), "Entrada", 1_000_000_000, "Presupuesto inicial de la emergencia", "UNGRD (subcuenta de la emergencia)", "Público", "Sí", "Libre", ""),
    ("M02", date(2026, 9, 5), "Entrada", 250_000_000, "Aporte de cooperación internacional", "Agencia de cooperación (ficticia)", "Cooperación", "Sí", "Libre", ""),
    ("M03", date(2026, 10, 1), "Salida", 150_000_000, "Traslado a reconstrucción de vivienda", "UNGRD (subcuenta de la emergencia)", "Público", "Sí", "Libre", "M01"),
    ("M04", date(2026, 10, 20), "Entrada", 80_000_000, "Aporte privado anunciado, todavía sin respaldo verificable", "Fundación Techo Seguro (ficticia)", "Privado", "No", "Libre", ""),
    ("M05", date(2026, 10, 24), "Entrada", 40_000_000, "Aporte de cooperación con destino: solo agua y saneamiento", "Fondo de agua de cooperación (ficticio)", "Cooperación", "Sí", "Agua y saneamiento", ""),
]
dv_tipo = DataValidation(type="list", formula1='"Entrada,Salida"', allow_blank=False)
dv_actor = DataValidation(type="list", formula1='"Público,Cooperación,Privado"', allow_blank=True)
dv_sino = DataValidation(type="list", formula1='"Sí,No"', allow_blank=True)
dv_dest = DataValidation(type="list", formula1='"Libre,Agua y saneamiento,Albergue,Alimentación,Salud,Aseo y no alimentarios,Transporte y logística,Reserva"', allow_blank=True)
for dv in (dv_tipo, dv_actor, dv_sino, dv_dest):
    wm.add_data_validation(dv)


def mov_formulas(i):
    put(wm, i, 6, f'=IF(D{i}="","",IF(J{i}<>"Sí",0,IF(C{i}="Salida",-D{i},D{i})))', CALC, COP)
    put(wm, i, 9, f'=IF(H{i}="","",IF(H{i}="Público","Obligatorio","Voluntario"))')
    put(wm, i, 13, f'=IF(D{i}="","",IF(K{i}="Libre",F{i},0))', CALC, COP)
    # SUMPRODUCT en vez de SUMIFS: algunos calculadores leen un criterio como "M05" como si no fuera texto.
    put(wm, i, 14, f'=IF(A{i}="","",SUMPRODUCT((Asignaciones!$P$2:$P$300=A{i})*(Asignaciones!$V$2:$V$300="Sí")*1,Asignaciones!$F$2:$F$300))', LINK, COP)
    put(wm, i, 15, f'=IF(C{i}<>"Entrada","",F{i}+SUMPRODUCT(($L$2:$L${MOV_LAST}=A{i})*1,$F$2:$F${MOV_LAST})-N{i})', CALC, COP)


MOV_LAST = 1 + len(movs) + 20  # deja espacio para agregar movimientos
for i, (mid, f, t, m, motivo, actor, tactor, verif, dest, desc) in enumerate(movs, 2):
    put(wm, i, 1, mid, INPUT)
    put(wm, i, 2, f, INPUT, DATE)
    put(wm, i, 3, t, INPUT)
    put(wm, i, 4, m, INPUT, COP)
    put(wm, i, 5, motivo, INPUT)
    put(wm, i, 7, actor, INPUT)
    put(wm, i, 8, tactor, INPUT)
    put(wm, i, 10, verif, INPUT)
    put(wm, i, 11, dest, INPUT)
    put(wm, i, 12, desc or None, INPUT)
    mov_formulas(i)
for i in range(2 + len(movs), MOV_LAST + 1):
    mov_formulas(i)
for i in range(2, MOV_LAST + 1):
    dv_tipo.add(wm.cell(row=i, column=3))
    dv_actor.add(wm.cell(row=i, column=8))
    dv_sino.add(wm.cell(row=i, column=10))
    dv_dest.add(wm.cell(row=i, column=11))
r = MOV_LAST + 2
put(wm, r, 5, "Presupuesto vigente (COP)", BOLD)
put(wm, r, 6, f"=SUM(F2:F{MOV_LAST})", BOLD, COP)
PRESUP = f"Movimientos!$F${r}"
put(wm, r + 1, 5, "Presupuesto libre, se reparte por porcentaje (COP)", BOLD)
put(wm, r + 1, 6, f"=SUM(M2:M{MOV_LAST})", BOLD, COP)
PRESUP_LIB = f"Movimientos!$F${r + 1}"
MOV_F, MOV_S = f"Movimientos!$B$2:$B${MOV_LAST}", f"Movimientos!$F$2:$F${MOV_LAST}"
MOV_ID, MOV_DEST, MOV_DESC, MOV_LIB = (f"Movimientos!$A$2:$A${MOV_LAST}", f"Movimientos!$K$2:$K${MOV_LAST}",
                                       f"Movimientos!$L$2:$L${MOV_LAST}", f"Movimientos!$M$2:$M${MOV_LAST}")
wm.cell(row=r + 2, column=5, value="Para agregar presupuesto o recortarlo, escribe una fila nueva arriba; todos los topes se recalculan. Un aporte sin respaldo verificado queda registrado pero no cuenta hasta que se verifique.").font = Font(name=F, italic=True)
wm["J1"].comment = Comment("Solo cuenta en el presupuesto lo que tiene respaldo verificable (por ejemplo, el acto administrativo o el certificado de la transferencia). El reto lo exige para recursos públicos; los privados se registran de forma voluntaria.", "Centinela")
wm["K1"].comment = Comment("Libre: el aporte se reparte entre todos los rubros según su porcentaje. Un rubro: el aporte solo sube el tope de ese rubro y solo puede pagar asignaciones de ese rubro (por ejemplo, cooperación que llega solo para agua).", "Centinela")
wm["L1"].comment = Comment("Para una salida: de qué aporte sale la plata. Reduce el saldo de ese aporte desde la fecha de la salida.", "Centinela")
wm["O1"].comment = Comment("Lo que cuenta del aporte, menos las salidas que se descuentan de él, menos las asignaciones que reservaron cupo con él como fuente.", "Centinela")

# ---------------------------------------------------------------- Precios de referencia
wr = wb.create_sheet("Precios de referencia")
header(wr, 1, ["Código", "Ítem", "Unidad", "Rubro", "Precio de referencia (COP)", "Actividades CIIU que corresponden"], [9, 40, 12, 28, 24, 34])
CIIU_RUBRO = {
    "Albergue": "1392, 4649, 4690",
    "Agua y saneamiento": "1104, 3600, 4663, 4690",
    "Alimentación": "4631, 4711, 4690",
    "Aseo y no alimentarios": "4645, 4649, 4690",
    "Salud": "4645, 8621, 8699",
    "Transporte y logística": "4923, 5229",
}
items = [
    ("R01", "Colchoneta", "unidad", "Albergue", 85_000),
    ("R02", "Cobija sencilla", "unidad", "Albergue", 35_000),
    ("R03", "Carpa familiar para 4 personas", "unidad", "Albergue", 450_000),
    ("R04", "Agua potable en botellón de 20 L", "unidad", "Agua y saneamiento", 12_000),
    ("R05", "Tanque de agua de 1.000 L", "unidad", "Agua y saneamiento", 420_000),
    ("R06", "Mercado familiar para 15 días", "unidad", "Alimentación", 180_000),
    ("R07", "Kit de cocina familiar", "unidad", "Aseo y no alimentarios", 140_000),
    ("R08", "Kit de aseo familiar", "unidad", "Aseo y no alimentarios", 95_000),
    ("R09", "Botiquín tipo A", "unidad", "Salud", 120_000),
    ("R10", "Jornada de atención médica extramural", "jornada", "Salud", 8_500_000),
    ("R11", "Viaje de camión de carga de 10 t", "viaje", "Transporte y logística", 1_200_000),
    ("R12", "Pañales, paquete de 30", "paquete", "Aseo y no alimentarios", 45_000),
]
for i, it in enumerate(items, 2):
    for j, v in enumerate(it, 1):
        put(wr, i, j, v, INPUT, COP if j == 5 else None)
    put(wr, i, 6, CIIU_RUBRO[it[3]], INPUT)
wr["E1"].comment = Comment("Valores de ejemplo para la demo, no son precios oficiales. Reemplazar por precios de SECOP II, por el catálogo del instrumento de Atención a Emergencias de Colombia Compra Eficiente o por la tabla de la entidad.", "Centinela")
wr["F1"].comment = Comment("Códigos CIIU revisión 4 adaptada para Colombia. Si la actividad registrada del proveedor no está en esta lista, la factura levanta «Actividad no corresponde». Lista de ejemplo; ajustarla con la entidad.", "Centinela")
REF_COD, REF_PRE, REF_CIIU = "'Precios de referencia'!$A$2:$A$13", "'Precios de referencia'!$E$2:$E$13", "'Precios de referencia'!$F$2:$F$13"

# ---------------------------------------------------------------- Municipios
wmu = wb.create_sheet("Municipios")
header(wmu, 1, ["Código DIVIPOLA", "Municipio", "Departamento", "¿En el Reporte 054? (simulado)"], [16, 26, 18, 18])
municipios = [
    ("27001", "Quibdó", "Chocó", "Sí"),
    ("27660", "San José del Palmar", "Chocó", "Sí"),
    ("27361", "Istmina", "Chocó", "Sí"),
    ("66001", "Pereira", "Risaralda", "Sí"),
    ("66170", "Dosquebradas", "Risaralda", "Sí"),
    ("76147", "Cartago", "Valle del Cauca", "Sí"),
    ("76001", "Cali", "Valle del Cauca", "Sí"),
    ("63001", "Armenia", "Quindío", "Sí"),
    ("17001", "Manizales", "Caldas", "Sí"),
    ("91001", "Leticia", "Amazonas", "No"),
]
for i, m in enumerate(municipios, 2):
    for j, v in enumerate(m, 1):
        put(wmu, i, j, v, INPUT)
MUN_LAST = 1 + len(municipios)
wmu.cell(row=MUN_LAST + 2, column=1, value="Muestra simulada para la demo. La lista real sale del Reporte Situacional 054 de la UNGRD: la Corte Constitucional avaló la emergencia solo para los municipios con afectación según ese reporte.").font = Font(name=F, italic=True)
MUN_N, MUN_054 = f"Municipios!$B$2:$B${MUN_LAST}", f"Municipios!$D$2:$D${MUN_LAST}"

# ---------------------------------------------------------------- Rubros (se llena después de Asignaciones y Facturas)
wrb = wb.create_sheet("Rubros")
rubros = [
    ("Agua y saneamiento", 0.15),
    ("Albergue", 0.25),
    ("Alimentación", 0.20),
    ("Salud", 0.15),
    ("Aseo y no alimentarios", 0.10),
    ("Transporte y logística", 0.10),
    ("Reserva", 0.05),
]
RUB_N, RUB_P = "Rubros!$A$4:$A$10", "Rubros!$B$4:$B$10"

# ---------------------------------------------------------------- Cambios de porcentaje
CCOL = ["ID", "Fecha", "Rubro que cede", "Rubro que recibe", "Puntos porcentuales", "Justificación", "Aplicó (firma 1)",
        "Revisó después (firma 2)", "Estado de la revisión"]
wc = wb.create_sheet("Cambios de porcentaje")
header(wc, 1, CCOL, [6, 12, 24, 24, 12, 60, 26, 26, 14])
cambios = [
    ("C01", date(2026, 10, 26), "Reserva", "Salud", 0.03,
     "Salud quedó sobrecomprometido tras la salida del 1 de octubre. Se pasa reserva para no frenar la atención médica.",
     "Coordinador de la emergencia (rol)", "Operador neutral, p. ej. PNUD (rol)", "Revisado"),
]
dv_rub_c = DataValidation(type="list", formula1=f"={RUB_N}", allow_blank=True)
wc.add_data_validation(dv_rub_c)
CAM_LAST = 1 + len(cambios) + 10
for i, cm in enumerate(cambios, 2):
    for j, v in enumerate(cm, 1):
        put(wc, i, j, v, INPUT, DATE if j == 2 else (PCT if j == 5 else None))
    wc.cell(row=i, column=6).alignment = WRAP
for i in range(2, CAM_LAST + 1):
    dv_rub_c.add(wc.cell(row=i, column=3))
    dv_rub_c.add(wc.cell(row=i, column=4))
wc.cell(row=CAM_LAST + 2, column=1, value="Cada cambio aplica al instante con la firma de quien coordina, para no frenar compras urgentes; una segunda persona lo revisa después. Nada se borra: para deshacer un cambio se escribe otro en sentido contrario. Los porcentajes deben seguir sumando 100 %.").font = Font(name=F, italic=True)
CAM_F, CAM_O, CAM_D, CAM_P = (f"'Cambios de porcentaje'!$B$2:$B${CAM_LAST}", f"'Cambios de porcentaje'!$C$2:$C${CAM_LAST}",
                              f"'Cambios de porcentaje'!$D$2:$D${CAM_LAST}", f"'Cambios de porcentaje'!$E$2:$E${CAM_LAST}")

# ---------------------------------------------------------------- Proveedores
PCOL = ["ID", "Proveedor (ficticio)", "NIT (ficticio)", "Fecha de matrícula", "Último año renovado", "Contratos públicos previos",
        "Sanciones en SECOP", "Representante es servidor público", "Ingresos declarados (COP)", "Actividad CIIU",
        "RUT activo (simulado)", "Beneficiarios finales registrados (simulado)", "Inscripción en Centinela", "Zona afectada",
        "Límite del proveedor (COP)", "Comprometido con el proveedor (COP)",
        "Recién creado", "Matrícula sin renovar", "Sin trayectoria", "Sancionado", "Conflicto de interés", "Tamaño atípico",
        "Sin RUT o beneficiarios finales", "Número de alertas", "Semáforo", "De dónde sale cada dato"]
PC = cols(PCOL)
wpv = wb.create_sheet("Proveedores")
header(wpv, 1, PCOL, [6, 36, 13, 13, 11, 11, 11, 13, 17, 10, 11, 14, 13, 10, 17, 17, 10, 11, 11, 11, 11, 11, 13, 10, 11, 58])
provs = [
    ("P01", "Carpas y Refugios del Pacífico S.A.S.", "999100001", date(2011, 3, 15), 2026, 34, 0, "No", 2_800_000_000, "1392", "Sí", "Sí", date(2026, 8, 13), "Sí"),
    ("P02", "Dotaciones El Descanso S.A.S.", "999100002", date(2008, 6, 2), 2026, 52, 0, "No", 5_100_000_000, "4649", "Sí", "Sí", date(2026, 8, 13), "No"),
    ("P03", "Albergues Express S.A.S.", "999100003", date(2026, 7, 28), 2026, 0, 0, "No", 0, "4649", "Sí", "Sí", date(2026, 8, 26), "No"),
    ("P04", "Aguas Andinas del Quindío S.A.S.", "999100004", date(2015, 1, 20), 2026, 18, 0, "No", 1_900_000_000, "3600", "Sí", "Sí", date(2026, 8, 13), "Sí"),
    ("P05", "Alimentos del Eje Ltda.", "999100005", date(2012, 9, 9), 2026, 41, 0, "No", 7_400_000_000, "4631", "Sí", "Sí", date(2026, 8, 14), "Sí"),
    ("P06", "Suministros Médicos La Cumbre S.A.S.", "999100006", date(2017, 4, 3), 2025, 9, 1, "No", 900_000_000, "4645", "Sí", "Sí", date(2026, 8, 20), "No"),
    ("P07", "Aseo Total del Café S.A.S.", "999100007", date(2019, 10, 14), 2026, 12, 0, "Sí", 650_000_000, "4645", "Sí", "Sí", date(2026, 8, 25), "Sí"),
    ("P08", "Transportes La Montaña S.A.S.", "999100008", date(2010, 2, 11), 2026, 27, 0, "No", 3_300_000_000, "4923", "Sí", "Sí", date(2026, 8, 30), "No"),
    ("P09", "Mercados Solidarios S.A.S.", "999100009", date(2025, 11, 20), 2025, 1, 0, "No", 120_000_000, "4711", "Sí", "Sí", date(2026, 9, 5), "No"),
    ("P10", "Inversiones Multiservicios del Sur S.A.S.", "999100010", date(2014, 5, 6), 2026, 15, 0, "No", 2_000_000_000, "4111", "Sí", "Sí", date(2026, 8, 30), "No"),
    ("P11", "Logística Integral del Centro S.A.S.", "999100011", date(2013, 2, 18), 2026, 22, 0, "No", 1_500_000_000, "4923", "Sí", "No", date(2026, 10, 1), "No"),
    ("P12", "Suministros y Aseo del Otún S.A.S.", "999100012", date(2016, 7, 11), 2026, 6, 0, "No", 800_000_000, "4649", "Sí", "Sí", date(2026, 10, 5), "Sí"),
]
PV_LAST = 1 + len(provs)
fuente = ("Matrícula, renovación, ingresos y CIIU: rues/entity-by-nit. Contratos previos: secop/profile. Sanciones: secop/sanctions-search "
          "(y procuraduria/disciplinary-records para antecedentes). Servidor público: sigep/servants-search. RUT y beneficiarios finales: "
          "simulados en el prototipo (en la realidad, DIAN y su Registro Único de Beneficiarios Finales).")
for i, p in enumerate(provs, 2):
    for j, v in enumerate(p, 1):
        put(wpv, i, j, v, INPUT, DATE if j in (4, 13) else (COP if j == 9 else None))
    put(wpv, i, 15, f'={P["lim_base"]}*IF(M{i}-{P["fecha"]}>{P["tarde_dias"]},{P["f_tarde"]},1)*IF(N{i}="Sí",{P["f_local"]},1)', CALC, COP)
    put(wpv, i, 16, f'=SUMIFS(Asignaciones!$F:$F,Asignaciones!$D:$D,A{i},Asignaciones!$V:$V,"Sí")', LINK, COP)
    put(wpv, i, 17, f'=IF({P["fecha"]}-D{i}<{P["dias"]},"Sí","No")')
    put(wpv, i, 18, f'=IF(E{i}<YEAR({P["fecha"]}),"Sí","No")')
    put(wpv, i, 19, f'=IF(F{i}=0,"Sí","No")')
    put(wpv, i, 20, f'=IF(G{i}>0,"Sí","No")')
    put(wpv, i, 21, f'=IF(H{i}="Sí","Sí","No")')
    put(wpv, i, 22, f'=IF(P{i}=0,"No",IF(I{i}=0,"Sí",IF(P{i}>I{i}*{P["tam"]},"Sí","No")))')
    put(wpv, i, 23, f'=IF(OR(K{i}="No",L{i}="No"),"Sí","No")')
    put(wpv, i, 24, f'=COUNTIF(Q{i}:W{i},"Sí")')
    put(wpv, i, 25, f'=IF(OR(T{i}="Sí",U{i}="Sí",X{i}>=2),"Rojo",IF(X{i}=1,"Amarillo","Verde"))')
    put(wpv, i, 26, fuente if i == 2 else "Igual que arriba").alignment = WRAP
PV_ID, PV_NOM, PV_NIT = f"Proveedores!$A$2:$A${PV_LAST}", f"Proveedores!$B$2:$B${PV_LAST}", f"Proveedores!$C$2:$C${PV_LAST}"
PV_CIIU, PV_LIM, PV_SEM = f"Proveedores!$J$2:$J${PV_LAST}", f"Proveedores!$O$2:$O${PV_LAST}", f"Proveedores!$Y$2:$Y${PV_LAST}"
wpv["O1"].comment = Comment("Límite base × factor por inscripción tardía (si se inscribió más tarde de lo que dice Parámetros) × factor local (si es de la zona afectada).", "Centinela")

# ---------------------------------------------------------------- Asignaciones
ACOL = ["ID", "Fecha", "Rubro", "Proveedor", "Nombre del proveedor", "Monto (COP)", "Municipio", "Presupuesto libre en esa fecha (COP)",
        "Porcentaje del rubro en esa fecha", "Aportes con destino al rubro (COP)", "Tope del rubro en esa fecha (COP)", "¿Cabe en el tope?",
        "¿En el Reporte 054?", "Límite del proveedor (COP)", "¿Cabe en el límite del proveedor?", "Fuente (aporte que la paga)",
        "Saldo de la fuente antes (COP)", "¿La fuente sirve?", "Por qué", "Semáforo del proveedor", "Decisión", "Reserva cupo"]
wa = wb.create_sheet("Asignaciones")
header(wa, 1, ACOL, [7, 12, 24, 10, 34, 17, 18, 20, 12, 18, 20, 12, 12, 18, 14, 12, 18, 11, 56, 12, 14, 10])
asig = [
    (date(2026, 8, 14), "Albergue", "P01", 150_000_000, "Quibdó", "M01"),
    (date(2026, 8, 15), "Agua y saneamiento", "P04", 60_000_000, "Armenia", "M01"),
    (date(2026, 8, 20), "Albergue", "P02", 90_000_000, "Pereira", "M01"),
    (date(2026, 8, 22), "Alimentación", "P05", 120_000_000, "Manizales", "M01"),
    (date(2026, 8, 28), "Albergue", "P03", 30_000_000, "Cali", "M01"),
    (date(2026, 9, 6), "Salud", "P06", 170_000_000, "Cali", "M01"),
    (date(2026, 9, 8), "Albergue", "P03", 30_000_000, "Cali", "M01"),
    (date(2026, 9, 10), "Aseo y no alimentarios", "P07", 45_000_000, "Dosquebradas", "M01"),
    (date(2026, 9, 12), "Transporte y logística", "P08", 40_000_000, "Cartago", "M01"),
    (date(2026, 9, 15), "Alimentación", "P09", 50_000_000, "Quibdó", "M01"),
    (date(2026, 10, 5), "Salud", "P06", 10_000_000, "Cali", "M01"),
    (date(2026, 10, 8), "Agua y saneamiento", "P04", 30_000_000, "Armenia", "M01"),
    (date(2026, 10, 9), "Albergue", "P02", 5_000_000, "Pereira", "M01"),
    # Casos nuevos
    (date(2026, 10, 20), "Transporte y logística", "P11", 60_000_000, "Cali", "M01"),  # A14: proveedor tardío, supera su límite
    (date(2026, 10, 21), "Aseo y no alimentarios", "P12", 60_000_000, "Pereira", "M01"),  # A15: tardío pero local, cabe; Aseo queda En alerta
    (date(2026, 10, 22), "Alimentación", "P05", 20_000_000, "Leticia", "M02"),  # A16: municipio fuera del Reporte 054
    (date(2026, 10, 23), "Alimentación", "P10", 20_000_000, "Istmina", "M02"),  # A17: se aprueba; su factura prueba el CIIU
    (date(2026, 10, 25), "Agua y saneamiento", "P04", 30_000_000, "Armenia", "M05"),     # A18: la paga el aporte con destino a agua
    (date(2026, 10, 26), "Alimentación", "P05", 10_000_000, "Manizales", "M05"),          # A19: esa fuente no financia alimentación
]
dv_rubro = DataValidation(type="list", formula1=f"={RUB_N}", allow_blank=False)
dv_mun = DataValidation(type="list", formula1=f"={MUN_N}", allow_blank=False)
wa.add_data_validation(dv_rubro)
wa.add_data_validation(dv_mun)
dv_fuente = DataValidation(type="list", formula1=f"={MOV_ID}", allow_blank=False)
wa.add_data_validation(dv_fuente)
for i, (f, rb, pv, m, mun, fuente) in enumerate(asig, 2):
    put(wa, i, 1, f"A{i-1:02d}", INPUT)
    put(wa, i, 2, f, INPUT, DATE)
    put(wa, i, 3, rb, INPUT)
    dv_rubro.add(wa.cell(row=i, column=3))
    put(wa, i, 4, pv, INPUT)
    put(wa, i, 5, f"=INDEX({PV_NOM},MATCH(D{i},{PV_ID},0))", LINK)
    put(wa, i, 6, m, INPUT, COP)
    put(wa, i, 7, mun, INPUT)
    dv_mun.add(wa.cell(row=i, column=7))
    put(wa, i, 8, f'=SUMIFS({MOV_LIB},{MOV_F},"<="&B{i})', LINK, COP)
    put(wa, i, 9, f'=INDEX({RUB_P},MATCH(C{i},{RUB_N},0))+SUMIFS({CAM_P},{CAM_D},C{i},{CAM_F},"<="&B{i})-SUMIFS({CAM_P},{CAM_O},C{i},{CAM_F},"<="&B{i})', CALC, PCT)
    put(wa, i, 10, f'=SUMIFS({MOV_S},{MOV_F},"<="&B{i},{MOV_DEST},C{i})', LINK, COP)
    put(wa, i, 11, f"=ROUND(I{i}*H{i},0)+J{i}", CALC, COP)
    prev_r = f'SUMIFS($F$1:F{i-1},$C$1:C{i-1},C{i},$V$1:V{i-1},"Sí")'
    prev_p = f'SUMIFS($F$1:F{i-1},$D$1:D{i-1},D{i},$V$1:V{i-1},"Sí")'
    f_dest = f"INDEX({MOV_DEST},MATCH(P{i},{MOV_ID},0))"
    f_fecha = f"INDEX({MOV_F},MATCH(P{i},{MOV_ID},0))"
    put(wa, i, 12, f'=IF({prev_r}+F{i}<=K{i},"Cabe","No cabe")')
    put(wa, i, 13, f'=INDEX({MUN_054},MATCH(G{i},{MUN_N},0))', LINK)
    put(wa, i, 14, f"=INDEX({PV_LIM},MATCH(D{i},{PV_ID},0))", LINK, COP)
    put(wa, i, 15, f'=IF({prev_p}+F{i}<=N{i},"Cabe","No cabe")')
    put(wa, i, 16, fuente, INPUT)
    dv_fuente.add(wa.cell(row=i, column=16))
    put(wa, i, 17, f'=SUMPRODUCT(({MOV_ID}=P{i})*1,{MOV_S})+SUMPRODUCT(({MOV_DESC}=P{i})*({MOV_F}<=B{i})*1,{MOV_S})-SUMPRODUCT(($P$1:P{i-1}=P{i})*($V$1:V{i-1}="Sí")*1,$F$1:F{i-1})', CALC, COP)
    put(wa, i, 18, f'=IF({f_fecha}>B{i},"No",IF(AND({f_dest}<>"Libre",{f_dest}<>C{i}),"No",IF(Q{i}<F{i},"No","Sí")))')
    put(wa, i, 19, f'=IF(L{i}="No cabe","No cabe: el rubro ya tenía "&FIXED({prev_r},0)&" de un tope de "&FIXED(K{i},0),'
                   f'IF(M{i}<>"Sí","Fuera del Reporte 054: "&G{i}&" no tiene afectación reportada",'
                   f'IF(O{i}="No cabe","Supera el límite del proveedor: ya tenía "&FIXED({prev_p},0)&" de un límite de "&FIXED(N{i},0),'
                   f'IF(R{i}="No","La fuente "&P{i}&" no sirve: "&IF({f_fecha}>B{i},"todavía no había llegado",IF(AND({f_dest}<>"Libre",{f_dest}<>C{i}),"solo financia "&{f_dest},"le quedaban "&FIXED(Q{i},0)&" y no alcanza")),'
                   f'"Cabe: quedan "&FIXED(K{i}-{prev_r}-F{i},0)&" en el rubro. La paga "&P{i}))))').alignment = WRAP
    put(wa, i, 20, f"=INDEX({PV_SEM},MATCH(D{i},{PV_ID},0))", LINK)
    put(wa, i, 21, f'=IF(V{i}="No","Bloqueada",IF(T{i}="Rojo","En revisión","Aprobada"))', BOLD)
    put(wa, i, 22, f'=IF(OR(L{i}="No cabe",M{i}<>"Sí",O{i}="No cabe",R{i}="No"),"No","Sí")')
ASIG_LAST = 1 + len(asig)
nota = ("La solicitud en revisión sí reserva su cupo en el tope y en el límite del proveedor, para que no se apruebe otra cosa con "
        "ese dinero mientras alguien revisa al proveedor. Si la revisión la rechaza, el cupo se libera.")
c = wa.cell(row=ASIG_LAST + 2, column=1, value="Reglas: primero el dinero del rubro (columna L), después el municipio (M), después el límite del proveedor (O), después la fuente (R) y al final el semáforo del proveedor (T). La fuente la propone la aplicación por orden de llegada (el aporte libre más antiguo con saldo); un aporte con destino solo paga asignaciones de su rubro. " + nota)
c.font, c.alignment = Font(name=F, italic=True), WRAP
wa.merge_cells(start_row=ASIG_LAST + 2, start_column=1, end_row=ASIG_LAST + 3, end_column=22)
wa.row_dimensions[ASIG_LAST + 2].height = 30
wa["P1"].comment = Comment("El aporte (movimiento) que paga esta asignación. Así cada peso comprometido tiene un origen. La aplicación lo propone por orden de llegada; un aporte con destino solo puede pagar asignaciones de su rubro.", "Centinela")
wa["I1"].comment = Comment("Porcentaje inicial del rubro más los cambios de porcentaje con fecha hasta la de la solicitud. Así un cambio posterior no altera las decisiones ya tomadas.", "Centinela")

# ---------------------------------------------------------------- Facturas
FCOL = ["ID", "Fecha", "Proveedor", "NIT", "Número de factura", "Rubro", "Código del ítem", "Cantidad", "Precio unitario (COP)",
        "Valor (COP)", "Municipio de entrega", "Entidad que compra", "Recibido confirmado (evento 032 en la DIAN)",
        "Cantidad recibida", "CUFE (ficticio)",
        "Repetida", "Sobreprecio", "Proveedor en rojo", "Supera lo asignado", "Sin constancia", "Compra partida",
        "Actividad no corresponde", "Entrega parcial", "Compra duplicada entre actores",
        "Alertas", "Puntaje de riesgo (0-100)", "Semáforo", "Estado", "De dónde sale el puntaje", "Resultado esperado", "¿Coincide?"]
FC = cols(FCOL)
wf = wb.create_sheet("Facturas")
header(wf, 1, FCOL, [6, 12, 10, 12, 12, 22, 9, 9, 14, 15, 16, 26, 13, 10, 13,
                     10, 11, 11, 11, 11, 11, 11, 11, 12, 34, 11, 10, 12, 44, 34, 10])

UNGRD = "UNGRD (coordinador)"
MUN_PV = {"P01": "Quibdó", "P02": "Pereira", "P03": "Cali", "P04": "Armenia", "P05": "Manizales", "P06": "Cali",
          "P07": "Dosquebradas", "P08": "Cartago", "P09": "Quibdó"}
# (fecha, proveedor, número, rubro, ítem, cantidad, precio, constancia, cufe, errores sembrados[, municipio, entidad, cantidad recibida])
fact = [
    (date(2026, 8, 20), "P04", "AA-2201", "Agua y saneamiento", "R04", 2000, 12_000, "Sí", "cufe-7f21", []),
    (date(2026, 8, 25), "P01", "CR-0911", "Albergue", "R03", 120, 450_000, "Sí", "cufe-1a02", []),
    (date(2026, 8, 28), "P05", "AE-5530", "Alimentación", "R06", 250, 180_000, "Sí", "cufe-3c44", []),
    (date(2026, 8, 29), "P02", "DD-1180", "Albergue", "R01", 300, 85_000, "Sí", "cufe-9b10", []),
    (date(2026, 9, 2), "P01", "CR-0915", "Albergue", "R01", 400, 85_000, "Sí", "cufe-1a07", []),
    (date(2026, 9, 3), "P01", "CR-0915", "Albergue", "R01", 400, 85_000, "Sí", "cufe-1a19", ["Repetida"]),
    (date(2026, 9, 5), "P04", "AA-2214", "Agua y saneamiento", "R05", 40, 420_000, "Sí", "cufe-7f30", []),
    (date(2026, 9, 8), "P06", "SM-0042", "Salud", "R09", 300, 120_000, "Sí", "cufe-5d01", ["Proveedor en rojo"]),
    (date(2026, 9, 10), "P02", "DD-1192", "Albergue", "R02", 600, 35_000, "Sí", "cufe-9b22", []),
    (date(2026, 9, 12), "P03", "AX-0001", "Albergue", "R03", 40, 450_000, "Sí", "cufe-0e01", ["Proveedor en rojo"]),
    (date(2026, 9, 14), "P08", "TM-3310", "Transporte y logística", "R11", 15, 1_200_000, "Sí", "cufe-8a11", []),
    (date(2026, 9, 18), "P05", "AE-5561", "Alimentación", "R06", 200, 180_000, "Sí", "cufe-3c51", []),
    (date(2026, 9, 18), "P05", "AE-5562", "Alimentación", "R06", 200, 180_000, "Sí", "cufe-3c52", ["Repetida"]),
    (date(2026, 9, 20), "P01", "CR-0930", "Albergue", "R02", 800, 35_000, "Sí", "cufe-1a33", []),
    (date(2026, 9, 20), "P06", "SM-0047", "Salud", "R10", 8, 8_500_000, "Sí", "cufe-5d09", ["Proveedor en rojo"]),
    (date(2026, 9, 22), "P09", "MS-0104", "Alimentación", "R06", 150, 180_000, "Sí", "cufe-6f02", []),
    (date(2026, 9, 25), "P02", "DD-1210", "Albergue", "R01", 200, 144_500, "Sí", "cufe-9b40", ["Sobreprecio"]),
    (date(2026, 9, 28), "P02", "DD-1215", "Albergue", "R02", 100, 35_000, "No", "cufe-9b44", ["Sin constancia"]),
    (date(2026, 10, 2), "P07", "AT-0761", "Aseo y no alimentarios", "R08", 250, 95_000, "Sí", "cufe-4b12", ["Proveedor en rojo"]),
    (date(2026, 10, 3), "P08", "TM-3342", "Transporte y logística", "R11", 14, 1_200_000, "Sí", "cufe-8a19", []),
    (date(2026, 10, 6), "P09", "MS-0117", "Alimentación", "R06", 100, 180_000, "Sí", "cufe-6f09", []),
    (date(2026, 10, 7), "P02", "DD-1222", "Albergue", "R02", 300, 35_000, "Sí", "cufe-9b51", []),
    (date(2026, 10, 9), "P07", "AT-0779", "Aseo y no alimentarios", "R12", 200, 45_000, "Sí", "cufe-4b20", ["Proveedor en rojo"]),
    (date(2026, 10, 10), "P03", "AX-0004", "Albergue", "R02", 200, 35_000, "Sí", "cufe-0e03", ["Proveedor en rojo"]),
    (date(2026, 10, 12), "P04", "AA-2240", "Agua y saneamiento", "R04", 1500, 17_400, "Sí", "cufe-7f44", ["Sobreprecio"]),
    (date(2026, 10, 14), "P09", "MS-0121", "Alimentación", "R06", 25, 180_000, "Sí", "cufe-6f12", []),
    (date(2026, 10, 15), "P04", "AA-2251", "Agua y saneamiento", "R05", 40, 420_000, "Sí", "cufe-7f30", ["Repetida"]),
    (date(2026, 10, 18), "P04", "AA-2260", "Agua y saneamiento", "R04", 300, 16_200, "Sí", "cufe-7f52", ["Sobreprecio"]),
    (date(2026, 10, 20), "P08", "TM-3377", "Transporte y logística", "R11", 6, 1_200_000, "Sí", "cufe-8a27", ["Supera lo asignado"]),
    (date(2026, 10, 22), "P04", "AA-2266", "Agua y saneamiento", "R04", 100, 12_000, "Sí", "cufe-7f58", []),
    (date(2026, 10, 23), "P02", "DD-1230", "Albergue", "R01", 220, 85_000, "Sí", "cufe-9b60", []),
    (date(2026, 10, 25), "P02", "DD-1231", "Albergue", "R01", 220, 85_000, "Sí", "cufe-9b61", ["Compra partida"]),
    # Casos nuevos
    (date(2026, 10, 26), "P10", "IM-2210", "Alimentación", "R06", 100, 180_000, "Sí", "cufe-a101", ["Actividad no corresponde"], "Istmina", UNGRD, 100),
    (date(2026, 10, 27), "P12", "SO-0031", "Aseo y no alimentarios", "R12", 200, 45_000, "Sí", "cufe-c201", ["Compra duplicada entre actores"], "Dosquebradas", "Fundación Techo Seguro (ficticia)", 200),
    (date(2026, 10, 28), "P12", "SO-0032", "Aseo y no alimentarios", "R08", 300, 95_000, "Sí", "cufe-c202", ["Entrega parcial"], "Pereira", UNGRD, 210),
]
assert len(fact) == 35
ORDER = ["Repetida", "Sobreprecio", "Proveedor en rojo", "Supera lo asignado", "Sin constancia", "Compra partida",
         "Actividad no corresponde", "Entrega parcial", "Compra duplicada entre actores"]
ALERT_COL = {n: FC[n] for n in ORDER}
esperado = []
for i, row in enumerate(fact, 2):
    f, pv, num, rb, cod, q, pu, cons, hue, errs = row[:10]
    if len(row) > 10:
        mun, ent, qrec = row[10:]
    else:
        mun, ent, qrec = MUN_PV[pv], UNGRD, (q if cons == "Sí" else None)
    put(wf, i, 1, f"F{i-1:02d}", INPUT)
    put(wf, i, 2, f, INPUT, DATE)
    put(wf, i, 3, pv, INPUT)
    put(wf, i, 4, f"=INDEX({PV_NIT},MATCH(C{i},{PV_ID},0))", LINK)
    put(wf, i, 5, num, INPUT)
    put(wf, i, 6, rb, INPUT)
    put(wf, i, 7, cod, INPUT)
    put(wf, i, 8, q, INPUT, "#,##0")
    put(wf, i, 9, pu, INPUT, COP)
    put(wf, i, 10, f"=H{i}*I{i}", CALC, COP)
    put(wf, i, 11, mun, INPUT)
    put(wf, i, 12, ent, INPUT)
    put(wf, i, 13, cons, INPUT)
    put(wf, i, 14, qrec, INPUT, "#,##0")
    put(wf, i, 15, hue, INPUT)
    up = i - 1
    # P Repetida (mismo NIT y número, mismo NIT, valor y fecha, o mismo CUFE)
    put(wf, i, 16, f'=IF(OR(COUNTIFS($D$1:D{up},D{i},$E$1:E{up},E{i})>0,'
                   f'COUNTIFS($D$1:D{up},D{i},$J$1:J{up},J{i},$B$1:B{up},B{i})>0,'
                   f'COUNTIF($O$1:O{up},O{i})>0),"Sí","No")')
    # Q Sobreprecio
    put(wf, i, 17, f'=IF(I{i}>INDEX({REF_PRE},MATCH(G{i},{REF_COD},0))*(1+{P["umbral"]}),"Sí","No")')
    # R Proveedor en rojo
    put(wf, i, 18, f'=IF(INDEX({PV_SEM},MATCH(C{i},{PV_ID},0))="Rojo","Sí","No")')
    # S Supera lo asignado
    put(wf, i, 19, f'=IF(SUMIFS($J$1:J{up},$C$1:C{up},C{i},$F$1:F{up},F{i},$AB$1:AB{up},"Para pago")+J{i}>SUMIFS(Asignaciones!$F:$F,Asignaciones!$D:$D,C{i},Asignaciones!$C:$C,F{i},Asignaciones!$V:$V,"Sí"),"Sí","No")')
    # T Sin constancia
    put(wf, i, 20, f'=IF(M{i}="No","Sí","No")')
    # U Compra partida
    ven = f'$C$2:C{i},C{i},$F$2:F{i},F{i},$B$2:B{i},">="&(B{i}-{P["vent"]}),$J$2:J{i},">="&({P["aprob"]}*{P["justo"]}),$J$2:J{i},"<"&{P["aprob"]}'
    put(wf, i, 21, f'=IF(AND(J{i}>={P["aprob"]}*{P["justo"]},J{i}<{P["aprob"]},COUNTIFS({ven})>=2,SUMIFS($J$2:J{i},{ven})>{P["aprob"]}),"Sí","No")')
    # V Actividad no corresponde
    put(wf, i, 22, f'=IF(ISNUMBER(SEARCH(INDEX({PV_CIIU},MATCH(C{i},{PV_ID},0)),INDEX({REF_CIIU},MATCH(G{i},{REF_COD},0)))),"No","Sí")')
    # W Entrega parcial
    put(wf, i, 23, f'=IF(AND(M{i}="Sí",N{i}<H{i}),"Sí","No")')
    # X Compra duplicada entre actores: otra entidad compró antes el mismo ítem para el mismo municipio, dentro de la ventana
    put(wf, i, 24, f'=IF(COUNTIFS($G$1:G{up},G{i},$K$1:K{up},K{i},$L$1:L{up},"<>"&L{i},$B$1:B{up},">="&(B{i}-{P["dup_dias"]}))>0,"Sí","No")')
    # Y Alertas
    put(wf, i, 25, "=MID(" + "&".join(f'IF({ALERT_COL[n]}{i}="Sí",", {n}","")' for n in ORDER) + ",3,300)").alignment = WRAP
    sobre_pct = f"(I{i}/INDEX({REF_PRE},MATCH(G{i},{REF_COD},0))-1)"
    sobre_pts = f"MIN(50,{P['w_sobre']}+ROUND(ROUND({sobre_pct},6)*50,0))"
    pts = {"Repetida": P["w_rep"], "Sobreprecio": sobre_pts, "Proveedor en rojo": P["w_rojo"], "Supera lo asignado": P["w_sup"],
           "Sin constancia": P["w_cons"], "Compra partida": P["w_part"], "Actividad no corresponde": P["w_ciiu"],
           "Entrega parcial": P["w_parcial"], "Compra duplicada entre actores": P["w_dup"]}
    # Z Puntaje
    put(wf, i, 26, "=MIN(100," + "+".join(f'IF({ALERT_COL[n]}{i}="Sí",{pts[n]},0)' for n in ORDER) + ")", BOLD, "0")
    # AA Semáforo, AB Estado
    put(wf, i, 27, f'=IF(Z{i}=0,"Verde",IF(Z{i}>={P["rojo"]},"Rojo","Ámbar"))')
    put(wf, i, 28, f'=IF(AA{i}="Verde","Para pago",IF(AA{i}="Ámbar","En revisión","Retenida"))')
    # AC De dónde sale el puntaje
    expl = {n: f'", {n.lower()} +"&{pts[n]}' for n in ORDER}
    expl["Sobreprecio"] = f'", sobreprecio de "&FIXED({sobre_pct}*100,0)&" % +"&{sobre_pts}'
    put(wf, i, 29, f'=IF(Z{i}=0,"Sin alertas",MID(' + "&".join(f'IF({ALERT_COL[n]}{i}="Sí",{expl[n]},"")' for n in ORDER)
        + f',3,400)&IF(Z{i}=100," (tope de 100)",""))').alignment = WRAP
    exp = ", ".join(e for e in ORDER if e in errs)
    put(wf, i, 30, exp, INPUT).alignment = WRAP
    put(wf, i, 31, f'=IF(Y{i}=AD{i},"Sí","No")')
    esperado.append({"id": f"F{i-1:02d}", "esperado": exp})
FL = 1 + len(fact)
r = FL + 2
put(wf, r, 29, "Facturas que coinciden con lo esperado", BOLD)
put(wf, r, 31, f'=COUNTIF(AE2:AE{FL},"Sí")&" de "&COUNTA(A2:A{FL})', BOLD)
put(wf, r + 1, 29, "Para pago / en revisión / retenidas", BOLD)
put(wf, r + 1, 31, f'=COUNTIF(AB2:AB{FL},"Para pago")&" / "&COUNTIF(AB2:AB{FL},"En revisión")&" / "&COUNTIF(AB2:AB{FL},"Retenida")', BOLD)
put(wf, r + 2, 29, "Solo la base original (F01 a F32)", BOLD)
put(wf, r + 2, 31, '=COUNTIF(AB2:AB33,"Para pago")&" / "&COUNTIF(AB2:AB33,"En revisión")&" / "&COUNTIF(AB2:AB33,"Retenida")', BOLD)
wf[f"{FC['Compra partida']}1"].comment = Comment("Mismo proveedor y rubro, dos o más facturas justo debajo del monto que exige aprobación, dentro de la ventana de días, que juntas lo superan. Se marca desde la segunda.", "Centinela")
wf[f"{FC['Puntaje de riesgo (0-100)']}1"].comment = Comment("Suma los puntos de cada alerta (ver Parámetros) y se topa en 100. La columna «De dónde sale el puntaje» dice de dónde sale cada punto.", "Centinela")
wf[f"{FC['Resultado esperado']}1"].comment = Comment("Errores sembrados a propósito. La aplicación debe levantar exactamente estas alertas. Sirve como prueba.", "Centinela")
wf[f"{FC['Supera lo asignado']}1"].comment = Comment("Suma lo que el proveedor ya tiene para pago en ese rubro, más esta factura, y lo compara con lo comprometido con él. Las facturas retenidas no cuentan: si se rechazan, no gastan el cupo.", "Centinela")
wf[f"{FC['CUFE (ficticio)']}1"].comment = Comment("Código único de la factura electrónica en la DIAN (en la realidad tiene 96 caracteres). Dos cargas con el mismo CUFE son la misma factura.", "Centinela")
wf[f"{FC['Recibido confirmado (evento 032 en la DIAN)']}1"].comment = Comment("En la aplicación se lee de la DIAN: el evento 032 (recibo del bien o prestación del servicio) es la constancia oficial de que la entidad recibió lo facturado. La confirmación en terreno la hace alguien distinto de quien compró.", "Centinela")
wf[f"{FC['Cantidad recibida']}1"].comment = Comment("Cantidad que confirma quien recibe en terreno (foto con hora, GPS y conteo). Si es menor que la facturada, la factura levanta «Entrega parcial» y no se paga completa.", "Centinela")
wf[f"{FC['Actividad no corresponde']}1"].comment = Comment("Compara la actividad CIIU del proveedor (hoja Proveedores) con las actividades que corresponden al ítem (hoja Precios de referencia).", "Centinela")
wf[f"{FC['Compra duplicada entre actores']}1"].comment = Comment("Otra entidad ya compró el mismo ítem para el mismo municipio dentro de la ventana de días. El reto la pide para que dos actores no compren lo mismo para el mismo lugar (quién hace qué y dónde).", "Centinela")

# ---------------------------------------------------------------- Rubros (contenido)
RCOL = ["Rubro", "Porcentaje inicial", "Cambios (puntos)", "Porcentaje vigente", "Aportes con destino (COP)", "Tope vigente (COP)", "Comprometido (COP)",
        "Saldo para asignar (COP)", "Facturado (COP)", "Para pago (COP)", "En revisión o retenido (COP)", "Uso del tope", "Estado"]
wrb["A1"] = "Presupuesto vigente (COP)"
wrb["A1"].font = BOLD
c = wrb["B1"]
c.value, c.font, c.number_format = f"={PRESUP}", Font(name=F, bold=True, color="008000"), COP
wrb["A2"] = "Presupuesto libre, se reparte por porcentaje (COP)"
wrb["A2"].font = BOLD
c = wrb["B2"]
c.value, c.font, c.number_format = f"={PRESUP_LIB}", Font(name=F, bold=True, color="008000"), COP
header(wrb, 3, RCOL, [26, 12, 12, 12, 16, 18, 18, 18, 18, 18, 18, 10, 18])
for i, (n, p) in enumerate(rubros, 4):
    put(wrb, i, 1, n, INPUT)
    put(wrb, i, 2, p, INPUT, PCT, YELLOW)
    put(wrb, i, 3, f"=SUMIFS({CAM_P},{CAM_D},A{i})-SUMIFS({CAM_P},{CAM_O},A{i})", LINK, PCT)
    put(wrb, i, 4, f"=ROUND(B{i}+C{i},6)", CALC, PCT)
    put(wrb, i, 5, f"=SUMIFS({MOV_S},{MOV_DEST},A{i})", LINK, COP)
    put(wrb, i, 6, f"=ROUND(D{i}*$B$2,0)+E{i}", CALC, COP)
    put(wrb, i, 7, f'=SUMIFS(Asignaciones!$F:$F,Asignaciones!$C:$C,A{i},Asignaciones!$V:$V,"Sí")', LINK, COP)
    put(wrb, i, 8, f"=F{i}-G{i}", CALC, COP)
    put(wrb, i, 9, f"=SUMIFS(Facturas!$J:$J,Facturas!$F:$F,A{i})", LINK, COP)
    put(wrb, i, 10, f'=SUMIFS(Facturas!$J:$J,Facturas!$F:$F,A{i},Facturas!$AB:$AB,"Para pago")', LINK, COP)
    put(wrb, i, 11, f"=I{i}-J{i}", CALC, COP)
    put(wrb, i, 12, f"=IF(F{i}=0,0,G{i}/F{i})", CALC, PCT)
    put(wrb, i, 13, f'=IF(G{i}>F{i},"Sobrecomprometido",IF(G{i}=F{i},"Bloqueado",IF(L{i}>={P["alerta"]},"En alerta","Abierto")))')
put(wrb, 11, 1, "Total", BOLD)
for col in "BCD":
    put(wrb, 11, " ABCDEFGHIJKLM".index(col), f"=SUM({col}4:{col}10)", BOLD, PCT)
for col in "EFGHIJK":
    put(wrb, 11, " ABCDEFGHIJKLM".index(col), f"=SUM({col}4:{col}10)", BOLD, COP)
wrb["A13"] = ("Reglas: el tope de cada rubro es su porcentaje vigente por el presupuesto libre, más los aportes que llegaron con destino a ese rubro. El porcentaje vigente es el inicial más los cambios "
              "de la hoja Cambios de porcentaje. Comprometido es lo aprobado más lo que está en revisión. Desde el 90 % del tope el rubro queda "
              "En alerta y se avisa a la coordinadora. Si lo comprometido llega al tope, el rubro queda Bloqueado. Si sale presupuesto o baja el "
              "porcentaje y lo comprometido queda por encima del nuevo tope, no se deshace nada: el rubro queda Sobrecomprometido y no admite "
              "asignaciones nuevas. Los porcentajes deben sumar 100 %.")
wrb["A13"].font, wrb["A13"].alignment = Font(name=F, italic=True), WRAP
wrb.merge_cells("A13:M15")
wrb.row_dimensions[13].height = 30

# ---------------------------------------------------------------- Ejemplos
we = wb.create_sheet("Ejemplos")
we.column_dimensions["A"].width = 34
we.column_dimensions["B"].width = 100
ej = [
    ("1. Un rubro llega a su tope",
     '="El 28 de agosto se pidió asignar "&FIXED(Asignaciones!F6,0)&" a Albergue. El presupuesto era "&FIXED(Asignaciones!H6,0)&", así que el tope de Albergue (25 %) era "&FIXED(Asignaciones!K6,0)&". Ya había "&FIXED(Asignaciones!F2+Asignaciones!F4,0)&" asignados. Decisión: "&Asignaciones!U6&"."'),
    ("2. Entra presupuesto y el rubro se desbloquea",
     '="El 5 de septiembre entraron "&FIXED(Movimientos!D3,0)&" de cooperación. El tope de Albergue subió a "&FIXED(Asignaciones!K8,0)&" y la misma solicitud de "&FIXED(Asignaciones!F8,0)&", repetida el 8 de septiembre, ahora sí cabe en el tope. Pero el proveedor está en "&LOWER(Asignaciones!T8)&", así que la decisión es: "&Asignaciones!U8&"."'),
    ("3. Sale presupuesto y un rubro queda sobrecomprometido",
     '="El 1 de octubre salieron "&FIXED(Movimientos!D4,0)&". El tope de Salud bajó a "&FIXED(Asignaciones!K12,0)&", pero ya tenía "&FIXED(Asignaciones!F7,0)&" comprometidos. No se deshace nada: Salud queda "&IF(Asignaciones!F7>Asignaciones!K12,"Sobrecomprometido","Abierto")&" y la solicitud del 5 de octubre queda "&Asignaciones!U12&"."'),
    ("4. La coordinadora reasigna porcentajes",
     '="El 26 de octubre la coordinadora pasó "&FIXED(\'Cambios de porcentaje\'!E2*100,0)&" puntos de "&\'Cambios de porcentaje\'!C2&" a "&\'Cambios de porcentaje\'!D2&", con justificación. El tope de Salud subió a "&FIXED(Rubros!F7,0)&" y Salud queda "&Rubros!M7&". El cambio aplicó al instante con una firma y una segunda persona lo revisó después: no frena la atención y queda registrado."'),
    ("5. Un aporte privado sin respaldo no cuenta",
     '="El 20 de octubre "&Movimientos!G5&" anunció "&FIXED(Movimientos!D5,0)&". Queda registrado como aporte "&LOWER(Movimientos!I5)&", pero sin respaldo verificado no suma: el presupuesto libre sigue en "&FIXED(Rubros!B2,0)&"."'),
    ("6. Quien se inscribe tarde tiene un límite menor",
     '="El 20 de octubre se pidió asignar "&FIXED(Asignaciones!F15,0)&" a un transportador inscrito el 1 de octubre. Su límite es "&FIXED(Asignaciones!N15,0)&" y la decisión es: "&Asignaciones!U15&". Al día siguiente, un proveedor también tardío pero de la zona afectada tiene un límite de "&FIXED(Asignaciones!N16,0)&" y su solicitud de "&FIXED(Asignaciones!F16,0)&" queda "&Asignaciones!U16&". Con ella, Aseo queda "&Rubros!M8&"."'),
    ("7. Gasto fuera del Reporte 054",
     '="El 22 de octubre se pidió asignar "&FIXED(Asignaciones!F17,0)&" en Alimentación para "&Asignaciones!G17&". Hay cupo, pero el municipio no está en el Reporte 054, así que la decisión es: "&Asignaciones!U17&"."'),
    ("8. De dónde sale la plata",
     '="El 24 de octubre llegaron "&FIXED(Movimientos!D6,0)&" de "&Movimientos!G6&", solo para "&LOWER(Movimientos!K6)&": ese aporte sube el tope de ese rubro y de ningún otro. A18 pidió "&FIXED(Asignaciones!F19,0)&" en agua con esa fuente: "&Asignaciones!U19&", y a la fuente le quedan "&FIXED(Movimientos!O6,0)&". A19 pidió "&FIXED(Asignaciones!F20,0)&" de la misma fuente para alimentación: "&Asignaciones!U20&", porque esa fuente solo financia agua. El aporte inicial M01 ya está asignado del todo (le quedan "&FIXED(Movimientos!O2,0)&") y a M02 le quedan "&FIXED(Movimientos!O3,0)&"."'),
]
put(we, 1, 1, "Caso", H_FONT, fill=H_FILL)
put(we, 1, 2, "Qué pasa (se calcula con los datos de las otras hojas)", H_FONT, fill=H_FILL)
for i, (t, fml) in enumerate(ej, 2):
    put(we, i, 1, t, BOLD).alignment = WRAP
    put(we, i, 2, fml).alignment = WRAP
    we.row_dimensions[i].height = 48

# ---------------------------------------------------------------- NITs reales SECOP
if not PUBLICA:
    wn = wb.create_sheet("NITs reales SECOP")
    header(wn, 1, ["NIT", "Proveedor", "Entidad contratante", "Departamento", "Valor del contrato (COP)", "Modalidad", "Fecha de firma", "Objeto (inicio)", "Enlace al proceso"],
           [12, 40, 40, 16, 20, 22, 12, 60, 18])
    d = json.load(open(SISMO))
    j = [x for x in d if (x.get("tipodocproveedor") or "").upper().startswith("NIT")]
    seen, out = set(), []
    for x in sorted(j, key=lambda x: -float(x["valor_del_contrato"] or 0)):
        if x["documento_proveedor"] in seen:
            continue
        seen.add(x["documento_proveedor"])
        out.append(x)
    for i, x in enumerate(out[:12], 2):
        url = x["urlproceso"]["url"] if isinstance(x["urlproceso"], dict) else x["urlproceso"]
        vals = [x["documento_proveedor"], x["proveedor_adjudicado"], x["nombre_entidad"], x["departamento"],
                float(x["valor_del_contrato"]), x["modalidad_de_contratacion"], date.fromisoformat(x["fecha_de_firma"][:10]),
                x["objeto_del_contrato"][:120]]
        for k, v in enumerate(vals, 1):
            put(wn, i, k, v, CALC, COP if k == 5 else (DATE if k == 7 else None))
        c = put(wn, i, 9, "Ver en SECOP")
        c.hyperlink, c.font = url, Font(name=F, color="0563C1", underline="single")
    nr = 2 + 12 + 1
    wn.cell(row=nr, column=1, value="Fuente: SECOP II, datos.gov.co (jbjy-vk9h), contratos firmados del 10 de agosto al 6 de diciembre de 2026 que mencionan el sismo o el terremoto; consulta del 9 de diciembre de 2026. Son los 12 proveedores con NIT de mayor valor. Sirven solo para probar en vivo la validación con Croma; estar en esta lista no implica ninguna irregularidad.").font = Font(name=F, italic=True)

orden = ["Léeme", "Parámetros", "Movimientos", "Cambios de porcentaje", "Rubros", "Asignaciones", "Proveedores",
         "Precios de referencia", "Municipios", "Facturas", "Ejemplos"] + ([] if PUBLICA else ["NITs reales SECOP"])
wb._sheets = [wb[n] for n in orden]
wb.active = 0
from openpyxl.workbook.properties import CalcProperties
wb.calculation = CalcProperties(fullCalcOnLoad=True)
# ---------------------------------------------------------------- Semáforo visual
from openpyxl.formatting.rule import CellIsRule, FormulaRule

TONOS = {
    "rojo": (Font(name=F, bold=True, color="A4282B"), PatternFill("solid", fgColor="F6DCDC")),
    "ambar": (Font(name=F, bold=True, color="8A5700"), PatternFill("solid", fgColor="FBEBC8")),
    "verde": (Font(name=F, bold=True, color="2E6B3F"), PatternFill("solid", fgColor="DCEFE1")),
}


def semaforo(ws, rango, reglas):
    """reglas: lista de (texto exacto, tono)."""
    for texto, tono in reglas:
        fuente_, fondo = TONOS[tono]
        ws.conditional_formatting.add(rango, CellIsRule(operator="equal", formula=[f'"{texto}"'], font=fuente_, fill=fondo))


SEM = [("Rojo", "rojo"), ("Amarillo", "ambar"), ("Verde", "verde")]
semaforo(wpv, f"Y2:Y{PV_LAST}", SEM)
semaforo(wpv, f"Q2:W{PV_LAST}", [("Sí", "rojo")])
semaforo(wm, f"J2:J{MOV_LAST}", [("No", "ambar"), ("Sí", "verde")])
semaforo(wa, f"L2:L{ASIG_LAST}", [("No cabe", "rojo"), ("Cabe", "verde")])
semaforo(wa, f"M2:M{ASIG_LAST}", [("No", "rojo"), ("Sí", "verde")])
semaforo(wa, f"O2:O{ASIG_LAST}", [("No cabe", "rojo"), ("Cabe", "verde")])
semaforo(wa, f"R2:R{ASIG_LAST}", [("No", "rojo"), ("Sí", "verde")])
semaforo(wa, f"T2:T{ASIG_LAST}", SEM)
semaforo(wa, f"U2:U{ASIG_LAST}", [("Bloqueada", "rojo"), ("En revisión", "ambar"), ("Aprobada", "verde")])
semaforo(wrb, "M4:M10", [("Sobrecomprometido", "rojo"), ("Bloqueado", "ambar"), ("En alerta", "ambar"), ("Abierto", "verde")])
semaforo(wmu, f"D2:D{MUN_LAST}", [("No", "rojo"), ("Sí", "verde")])
semaforo(wf, f"P2:X{FL}", [("Sí", "rojo")])
semaforo(wf, f"AA2:AA{FL}", [("Rojo", "rojo"), ("Ámbar", "ambar"), ("Verde", "verde")])
semaforo(wf, f"AB2:AB{FL}", [("Retenida", "rojo"), ("En revisión", "ambar"), ("Para pago", "verde")])
semaforo(wf, f"AE2:AE{FL}", [("No", "rojo"), ("Sí", "verde")])
wf.conditional_formatting.add(f"Z2:Z{FL}", FormulaRule(formula=[f"Z2>={P['rojo']}"], font=TONOS["rojo"][0], fill=TONOS["rojo"][1]))
wf.conditional_formatting.add(f"Z2:Z{FL}", FormulaRule(formula=[f"AND(Z2>0,Z2<{P['rojo']})"], font=TONOS["ambar"][0], fill=TONOS["ambar"][1]))
# Uso del tope en Rubros: rojo si pasa el 100 %, ámbar desde la alerta.
wrb.conditional_formatting.add("L4:L10", FormulaRule(formula=["L4>1"], font=TONOS["rojo"][0], fill=TONOS["rojo"][1]))
wrb.conditional_formatting.add("L4:L10", FormulaRule(formula=[f"AND(L4>={P['alerta']},L4<=1)"], font=TONOS["ambar"][0], fill=TONOS["ambar"][1]))
# Leyenda en el Léeme
fila = ws.max_row + 2
put(ws, fila, 1, "Colores de estado", BOLD)
for k, (txt, tono) in enumerate([("Rojo: bloquea, retiene o es grave (Rojo, Bloqueada, Retenida, Sobrecomprometido, alerta en Sí).", "rojo"),
                                 ("Ámbar: pide revisión humana o avisa (Amarillo, En revisión, En alerta, Bloqueado por llegar justo al tope, aporte sin respaldo).", "ambar"),
                                 ("Verde: sigue sin problema (Verde, Aprobada, Para pago, Abierto).", "verde")], 1):
    c = ws.cell(row=fila + k, column=1, value=txt)
    c.font, c.fill = TONOS[tono]

wb.save(SALIDA)
json.dump(esperado, open(ESPERADO, "w"), ensure_ascii=False, indent=1)
print("ok", wb.sheetnames)
