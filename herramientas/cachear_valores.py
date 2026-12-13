"""Calcula las fórmulas de un .xlsx con la librería formulas y guarda los resultados
como valores en caché (<v>) dentro del mismo archivo, sin tocar las fórmulas.
Así el archivo se ve con datos en vistas previas que no recalculan.

Uso: python cachear_valores.py <entrada.xlsx> <salida.xlsx>
"""
import re
import shutil
import sys
import tempfile
import zipfile
from xml.sax.saxutils import escape

import formulas

ENT, SAL = sys.argv[1], sys.argv[2]
tmpdir = tempfile.mkdtemp()
copia = f"{tmpdir}/calc.xlsx"
shutil.copy(ENT, copia)
sol = formulas.ExcelModel().loads(copia).finish().calculate()
vals = {}
for k, v in sol.items():
    m = re.match(r"'\[calc\.xlsx\](.+)'!([A-Z]+\d+)$", str(k))
    if not m or not hasattr(v, "value"):
        continue
    vals[(m.group(1).upper(), m.group(2))] = v.value[0][0]

z = zipfile.ZipFile(ENT)
wb = z.read("xl/workbook.xml").decode()
rels = z.read("xl/_rels/workbook.xml.rels").decode()
rid2file = {m.group(1): m.group(2) for m in re.finditer(r'<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"', rels)}
rid2file.update({m.group(2): m.group(1) for m in re.finditer(r'<Relationship[^>]*Target="([^"]+)"[^>]*Id="([^"]+)"', rels)})
sheetfile = {}
for m in re.finditer(r'<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"', wb):
    name = m.group(1).replace("&amp;", "&")
    target = rid2file[m.group(2)].lstrip("/")
    if not target.startswith("xl/"):
        target = "xl/" + target
    sheetfile[target] = name.upper()

puestos = sin_valor = 0


def poner(match, hoja):
    global puestos, sin_valor
    attrs, body = match.group(1), match.group(2)
    ref = re.search(r'\br="([A-Z]+\d+)"', attrs).group(1)
    val = vals.get((hoja, ref))
    if val is None or str(val) in ("empty", "None"):
        sin_valor += 1
        return match.group(0)
    attrs = re.sub(r'\s+t="[^"]*"', "", attrs)
    body = re.sub(r"<v>.*?</v>|<v\s*/>", "", body)
    if isinstance(val, bool):
        attrs += ' t="b"'
        v = "1" if val else "0"
    elif isinstance(val, (int, float)) or re.fullmatch(r"-?\d+(\.\d+)?([eE][-+]?\d+)?", str(val)):
        v = repr(float(val)) if not isinstance(val, str) else val
        if v.endswith(".0"):
            v = v[:-2]
    else:
        s = str(val)
        if s.startswith("#"):
            sin_valor += 1
            return match.group(0)
        attrs += ' t="str"'
        v = escape(s)
    puestos += 1
    return f"<c{attrs}>{body}<v>{v}</v></c>"


out = zipfile.ZipFile(SAL + ".tmp", "w", zipfile.ZIP_DEFLATED)
for item in z.infolist():
    data = z.read(item.filename)
    if item.filename in sheetfile:
        hoja = sheetfile[item.filename]
        xml = data.decode()
        xml = re.sub(r"<c(\s[^>]*?)(?<!/)>((?:(?!</c>).)*?<f[ >/](?:(?!</c>).)*?)</c>", lambda m: poner(m, hoja), xml, flags=re.S)
        data = xml.encode()
    out.writestr(item, data)
out.close()
shutil.move(SAL + ".tmp", SAL)
print(f"valores guardados: {puestos} · fórmulas sin valor: {sin_valor}")
