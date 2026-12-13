# 01 · Contexto

En una emergencia la plata sale rápido y los controles llegan tarde. Centinela pone el control en el momento del pago: valida al proveedor, el tope del rubro y la factura antes de girar.

## El evento

| Dato | Valor |
|---|---|
| Fechas | 12 y 13 de diciembre de 2026, 24 horas continuas |
| Lugar | Universidad del Rosario, Sede Claustro, Bogotá |
| Capa de datos | Croma (API y servidor MCP de datos del Estado) |
| Equipos | Hasta 4 personas. El reto 03 tiene 9 cupos |
| Entrega | Antes del domingo 13 a las 13:00: video de máximo 2 minutos y link del producto. Pitch deck y documentos, opcionales |
| Código | Se construye en el evento y debe ser público durante el evento |

Criterios del reto 03, con los pesos de [00-reto-oficial.md](00-reto-oficial.md):

| Criterio | Peso | Cómo lo atiende Centinela |
|---|---|---|
| Impacto público | 30 % | La factura con sobreprecio, el proveedor atípico o la duplicada se retienen antes del giro, y el cuadre por rubro se ve al instante. Se apoya en los contratos reales del sismo: 77 % por urgencia manifiesta, el epicentro casi sin contratos visibles |
| Solución técnica | 25 % | Tope = porcentaje × presupuesto libre, recalculado con cada movimiento; un rubro por encima del tope queda sobrecomprometido y bloquea lo nuevo. 35 facturas y 19 asignaciones con resultado esperado |
| Innovación | 20 % | Valida antes de asignar y antes de pagar, no después |
| Viabilidad | 15 % | Complementa a SECOP y a la contratación de emergencia. DIAN y RUES simulados detrás de un adaptador, con Croma en vivo para un NIT real. Cada cambio de topes queda en la bitácora |
| Pitch | 10 % | El ciclo completo con datos: proveedor, rubro, asignación, factura, recibido y alerta |

## El reto 03 Reconstrucción

**Entidades:** PNUD y ClickHouse. ClickHouse es patrocinador; usarlo no es obligatorio.

**Qué pide:** validar el gasto de la emergencia antes de girar, con topes por rubro y alertas de facturas repetidas, sobreprecios y proveedores atípicos.

**Flujo mínimo del PNUD:**

1. Validar al proveedor.
2. Asignar dinero a un rubro.
3. Cargar la factura con su constancia de recibido.
4. Ver el saldo por rubro.

No hay que confundirlo con el reto 02 Transparencia, de MinTIC: ese trata de las ayudas a comerciantes informales.

## El sismo del 10 de agosto de 2026

- Sismo de magnitud 7,4 con epicentro en San José del Palmar (Chocó). Afectó también a Valle del Cauca, Risaralda, Caldas, Quindío y Antioquia.
- A noviembre se reportaban:
    - unas 776.000 personas en el Registro Único de Damnificados;
    - cerca de 335 fallecidos;
    - 19.148 viviendas destruidas y 104.049 no habitables.
- La reconstrucción costaría entre COP 54 y 58 billones. Solo hay unos COP 8 billones identificados, según la Defensoría.

Las cifras varían entre fuentes y fechas de corte. Antes del pitch, confírmenlas con la UNGRD y citen la fecha.

## Lo que muestran los contratos del sismo (SECOP)

Consulta propia del 9 de diciembre de 2026: contratos con «sismo» o «terremoto» en el objeto, firmados desde el 10 de agosto. Se repitió en Croma el 11 de diciembre.

| Dato | Valor | Lectura |
|---|---|---|
| Contratos visibles (SECOP I y II) | 1.243 en Croma, unos 1.314 en datos.gov.co | La diferencia sale de cómo cada fuente busca las palabras |
| Valor total | COP 275.000 a 289.000 millones, según la fuente | Cerca del 0,5 % del costo estimado de la reconstrucción |
| Urgencia manifiesta (SECOP II) | 77 % del valor | Contratación directa, sin competencia |
| Pagado (SECOP II) | Menos del 10 % del valor | Las fuentes no coinciden (2,8 % y 8,3 %). Digan «menos del 10 %» y citen la fuente |
| Chocó, el epicentro | 16 contratos, COP 1.917 millones (0,7 %) | El epicentro casi no aparece |
| Concentración | 48 contratos de más de COP 1.000 millones suman el 79 % del valor | Las alertas deben mirar el monto, no solo el número de contratos |
| Contrato más grande | Más de COP 15.000 millones, por contratación directa, a una pyme cuyo primer y único contrato público es ese | El caso típico de «proveedor sin trayectoria». No prueba nada irregular |

Al hablar de casos reales, no se nombran empresas: son señales para revisar, no acusaciones.

## Normas verificadas

Se verificaron en el texto oficial vía Croma (SIDN, Rama Judicial) el 12 de diciembre de 2026.

| Norma | Qué dice | Qué significa para Centinela |
|---|---|---|
| Ley 80 de 1993, art. 42 | Hay urgencia manifiesta ante calamidad, fuerza mayor o desastre que exija actuar de inmediato. Se declara con un acto administrativo motivado | Es la vía por la que se contrata casi todo en la emergencia |
| Ley 80 de 1993, art. 41 | En urgencia se puede prescindir del contrato escrito y hasta del acuerdo sobre la remuneración. El precio se acuerda después | El riesgo de sobreprecio es mayor: por eso hay precio de referencia |
| Ley 80 de 1993, art. 43 | Los contratos de urgencia y su expediente van al control fiscal, que se pronuncia en 2 meses. El uso indebido es causal de mala conducta | Centinela le entrega a la Contraloría el expediente con cada alerta explicada |
| Ley 1523 de 2012, art. 66 | Los contratos de respuesta, rehabilitación y reconstrucción en zonas de desastre siguen las reglas de la contratación entre particulares. Su control fiscal es el de la urgencia manifiesta | El fondo de la emergencia contrata con reglas más flexibles, y eso pide más control en el pago |
| Resolución DIAN 227 de 2025 (anexo técnico) | Eventos de la factura: 030 acuse de recibo, 031 reclamo, 032 recibo del bien o servicio, 033 aceptación expresa, 034 aceptación tácita. El 032 exige el 030 antes. El 033 va después del 032, dentro de 3 días hábiles | La «constancia de recibido» que pide el PNUD es el evento 032 |
| Resolución DIAN 12 de 2021 (art. 5) y Decreto 723 de 2021 | Documento soporte en compras a no obligados a facturar: lo genera el comprador y, si es facturador electrónico, lo valida electrónicamente con la DIAN | Una compra a quien no factura también deja un documento verificable |

El monto que exige aprobación (COP 20 millones en la demo) es un parámetro de la entidad, no un valor de la ley.

## Lo que ya existe

Centinela no compite con estas herramientas: llena el hueco que hay entre ellas.

| Momento | Quién lo cubre hoy | Qué hace |
|---|---|---|
| Antes de contratar | Colombia Compra Eficiente: sistema de Alertas Tempranas, fortalecido en mayo de 2025 | Alertas sobre los procesos de SECOP |
| **Ejecución y pago** | **Nadie, según lo que se encontró → Centinela** | Factura por factura, antes de girar |
| Después de pagar | Contraloría: OCEANO y DIARI | Cruces de datos y alertas. En la pandemia, alertas en raciones del ICBF y sobrecostos en kits de la UNGRD, ya pagados |

Otros: el SATI de Bogotá (alertas para entidades del Distrito) y estudios con datos de SECOP (Fedesarrollo, Uniandes). No se verificó qué hace OCEANO por dentro, ni herramientas de otros países.

## Fuentes

- [Ley 80 de 1993 (SIDN vía Croma)](https://platform.usecroma.com/viewer?file=/sidn/norms/N968/Ley%25252080%252520de%2525201993.pdf&sig=BOD36Jd7xsH1YppYftWKAjeT_J9DfnhW&title=Ley%2080%20de%201993&cite=97479-98386)
- [Ley 1523 de 2012, art. 66 (SIDN vía Croma)](https://platform.usecroma.com/viewer?file=/sidn/norms/N5656/Ley%2525201523%252520de%2525202012.pdf&sig=V4L_1zj2IjNH1Ox8FV7ci3WOMIaaH7lK&title=Ley%201523%20de%202012&cite=91905-93132)
- [Resolución DIAN 227 de 2025, tabla de eventos (SIDN vía Croma)](https://platform.usecroma.com/viewer?file=/sidn/norms/N72268/DIAN%252520Resolucion%252520000227%252520de%2525202025.pdf&sig=gvleCEishbc0EK6gzeJdN-qGy9ZK4Pu8&title=Resoluci%C3%B3n%20227%20de%202025&cite=4849320-4851710)
- [DIAN: documento soporte en adquisiciones a no obligados a facturar](https://micrositios.dian.gov.co/sistema-de-facturacion-electronica/documento-soporte-en-adquisiciones-efectuadas-a-sujetos-no-obligados-a-expedir-factura-de-venta-o-documento-equivalente/)
- [Colombia Compra Eficiente: Alertas Tempranas](https://www.colombiacompra.gov.co/?p=20358)
- [El Heraldo: DIARI detecta alertas en regalías](https://www.elheraldo.co/colombia/2020/11/08/contraloria-detecta-99-alertas-en-varios-proyectos-de-regalias-771803/)
- [El Heraldo: sobrecostos en kits de la UNGRD](https://www.elheraldo.co/colombia/2020/10/21/director-de-ungrd-debera-responder-por-sobrecostos-en-kits-alimentarios-767438/)
- [Universidad del Rosario: estudio que menciona OCEANO](https://repository.urosario.edu.co/bitstreams/6bc34b7c-6d55-4333-bd4e-ec3f60c8105a/download)
- [Bogotá: SATI](https://bogota.gov.co/en/node/224913)
- SECOP I y II en datos.gov.co: consulta propia del 9 de diciembre de 2026. SECOP en Croma: consulta del 11 de diciembre de 2026.

Los enlaces del visor de Croma son firmados y pueden vencer. Para citar, busquen la norma de nuevo en Croma (`sidn_norms_search`).
