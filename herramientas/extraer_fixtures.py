"""Lee la hoja pública con valores cacheados y escribe tests/fixtures/*.json.
Uso: python extraer_fixtures.py <hoja.xlsx> <carpeta_fixtures>"""
import sys, json, pathlib, datetime, warnings
import openpyxl
warnings.simplefilter("ignore")
src, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
wb = openpyxl.load_workbook(src, data_only=True)

def fecha(v):
    return v.date().isoformat() if isinstance(v, datetime.datetime) else v
def bp(v):  # fracción -> puntos básicos enteros (0,15 -> 1500)
    return round(v * 10000)
def filas(ws, desde=2):
    for r in ws.iter_rows(min_row=desde, values_only=True):
        if r[0] is None: break
        yield r

# Parámetros: el orden de la pestaña es el del generador
claves = ["fecha_emergencia", "umbral_sobreprecio_bp", "dias_recien_creado", "tamano_atipico_bp", "monto_aprobacion",
          "partida_ventana_dias", "partida_justo_bp", "puntaje_rojo", "w_repetida", "w_rojo", "w_partida", "w_supera",
          "w_constancia", "w_sobreprecio_base", "alerta_bp", "limite_base", "tarde_dias", "factor_tarde_bp",
          "factor_local_bp", "via_urgente_horas", "bandeja_horas", "duplicada_ventana_dias", "w_actividad",
          "w_parcial", "w_duplicada"]
ws = wb["Parámetros"]; vals = [r[1] for r in filas(ws)]
assert len(vals) == len(claves) == 25, len(vals)
par = {}
for k, v in zip(claves, vals):
    par[k] = fecha(v) if k == "fecha_emergencia" else (bp(v) if k.endswith("_bp") else int(v))
etiquetas = [r[0] for r in filas(ws)]
# Valores que el doc 03 fija en el texto o en la fórmula y que la hoja no tiene como fila propia.
extra = {"w_sobreprecio_max": (50, "Puntos: sobreprecio, máximo (doc 03)"),
         "w_sobreprecio_por_punto_milesimas": (500, "Puntos: sobreprecio por punto porcentual, en milésimas (doc 03: medio punto)"),
         "w_no_existe_dian": (100, "Puntos: no existe en la DIAN [nueva] (doc 03)"),
         "puntaje_maximo": (100, "Tope del puntaje (doc 03)")}
claves = claves + list(extra)
etiquetas = etiquetas + [v[1] for v in extra.values()]
par.update({k: v[0] for k, v in extra.items()})
json.dump({"valores": par, "etiquetas": dict(zip(claves, etiquetas))}, open(out/"parametros.json","w"), ensure_ascii=False, indent=1)

movs = [{"id": r[0], "fecha": fecha(r[1]), "tipo": r[2], "monto": r[3], "actor": r[6], "tipoActor": r[7],
         "respaldoVerificado": r[9] == "Sí", "destino": None if r[10] == "Libre" else r[10], "descuentaDe": r[11],
         "esperado": {"cuentaEnPresupuesto": r[5], "registro": r[8], "asignado": r[13], "saldo": r[14]}}
        for r in filas(wb["Movimientos"])]
cambios = [{"id": r[0], "fecha": fecha(r[1]), "cede": r[2], "recibe": r[3], "puntosBp": bp(r[4])} for r in filas(wb["Cambios de porcentaje"])]
ws = wb["Rubros"]
rub = []
for r in ws.iter_rows(min_row=4, max_row=10, values_only=True):
    rub.append({"nombre": r[0], "porcentajeInicialBp": bp(r[1]),
                "esperado": {"porcentajeVigenteBp": bp(r[3]), "destino": r[4], "tope": r[5], "comprometido": r[6], "saldo": r[7],
                             "facturado": r[8], "paraPago": r[9], "revisionORetenido": r[10], "estado": r[12]}})
totales = {"presupuestoVigente": ws["B1"].value, "presupuestoLibre": ws["B2"].value}
provs = [{"id": r[0], "nombre": r[1], "nit": str(r[2]), "fechaMatricula": fecha(r[3]), "ultimoAnoRenovado": r[4], "contratosPrevios": r[5],
          "sanciones": r[6], "representanteServidor": r[7] == "Sí", "ingresos": r[8], "ciiu": str(r[9]),
          "rutActivo": r[10] == "Sí", "beneficiariosFinales": r[11] == "Sí", "inscripcion": fecha(r[12]), "zonaAfectada": r[13] == "Sí",
          "esperado": {"limite": r[14], "comprometido": r[15],
                       "alertas": {"recienCreado": r[16] == "Sí", "sinRenovar": r[17] == "Sí", "sinTrayectoria": r[18] == "Sí",
                                   "sancionado": r[19] == "Sí", "conflictoInteres": r[20] == "Sí", "tamanoAtipico": r[21] == "Sí",
                                   "sinRutOBeneficiarios": r[22] == "Sí"},
                       "numeroAlertas": r[23], "semaforo": r[24]}} for r in filas(wb["Proveedores"])]
precios = [{"codigo": r[0], "item": r[1], "unidad": r[2], "rubro": r[3], "precio": r[4], "ciiu": [c.strip() for c in str(r[5]).split(",")]}
           for r in filas(wb["Precios de referencia"])]
muns = [{"divipola": str(r[0]), "nombre": r[1], "departamento": r[2], "enReporte054": r[3] == "Sí"} for r in filas(wb["Municipios"])]
asig = [{"id": r[0], "fecha": fecha(r[1]), "rubro": r[2], "proveedor": r[3], "monto": r[5], "municipio": r[6], "fuente": r[15],
         "esperado": {"presupuestoLibre": r[7], "porcentajeBp": bp(r[8]), "destino": r[9], "tope": r[10], "cabeTope": r[11] == "Cabe",
                      "en054": r[12] == "Sí", "limite": r[13], "cabeLimite": r[14] == "Cabe", "saldoFuente": r[16],
                      "fuenteSirve": r[17] == "Sí", "porQue": r[18], "semaforo": r[19], "decision": r[20], "reservaCupo": r[21] == "Sí"}}
        for r in filas(wb["Asignaciones"])]
ALS = ["repetida", "sobreprecio", "proveedorRojo", "superaAsignado", "sinConstancia", "compraPartida", "actividadNoCorresponde",
       "entregaParcial", "duplicadaEntreActores"]
facts = [{"id": r[0], "fecha": fecha(r[1]), "proveedor": r[2], "nit": str(r[3]), "numero": r[4], "rubro": r[5], "item": r[6],
          "cantidad": r[7], "precioUnitario": r[8], "municipio": r[10], "entidad": r[11], "recibido": r[12] == "Sí",
          "cantidadRecibida": r[13], "cufe": r[14],
          "esperado": {"valor": r[9], "alertas": {k: r[15 + j] == "Sí" for j, k in enumerate(ALS)}, "puntaje": r[25],
                       "semaforo": r[26], "estado": r[27], "explicacion": r[28], "coincide": r[30] == "Sí"}}
         for r in filas(wb["Facturas"])]
assert len(asig) == 19 and len(facts) == 35 and len(provs) == 12, (len(asig), len(facts), len(provs))
assert all(f["esperado"]["coincide"] for f in facts)
semilla = {"movimientos": movs, "cambios": cambios, "rubros": rub, "totales": totales, "proveedores": provs,
           "precios": precios, "municipios": muns, "asignaciones": asig, "facturas": facts}
json.dump(semilla, open(out/"semilla.json", "w"), ensure_ascii=False, indent=1)
print("ok", {k: len(v) for k, v in semilla.items() if isinstance(v, list)})
