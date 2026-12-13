# 07 · Casos de prueba

La hoja `centinela_datos_demo.xlsx` es tres cosas a la vez: la especificación de las reglas, los datos de la demo y la prueba de la aplicación. La aplicación pasa cuando da, para cada caso, el mismo resultado que esta tabla.

Este es el único set de casos del proyecto (decidido el 12 dic): 35 facturas y 19 asignaciones. La tabla «Casos de prueba (32)» del Miro es un borrador anterior y no se usa para las pruebas, la demo ni el video.

Todos los proveedores, asignaciones, facturas y precios son ficticios. Los NIT ficticios empiezan por 999 para no coincidir con empresas reales.

> `centinela_datos_demo.xlsx` ya no trae la pestaña «NITs reales SECOP» y se puede subir al repositorio. Las empresas reales de contratos del sismo, para probar en vivo la consulta a Croma, están solo en la copia local `centinela_datos_demo_con_nits_reales.xlsx`. **Esa copia no se sube al repositorio.**

## Pestañas de la hoja

| Pestaña | Qué tiene |
|---|---|
| Léeme | Qué es cada pestaña y la leyenda de colores |
| Parámetros | Los 25 parámetros de [03-logica-de-negocio.md](03-logica-de-negocio.md) |
| Movimientos | Entradas y salidas de presupuesto, con el actor, su registro (obligatorio o voluntario), si el respaldo está verificado, su destino y cuánto se ha asignado con cada aporte |
| Cambios de porcentaje | Reasignaciones entre rubros, con fecha, justificación y firmas |
| Rubros | Porcentaje inicial, cambios, porcentaje vigente, topes y el cuadre por rubro |
| Asignaciones | 19 solicitudes, con las cinco revisiones (tope, Reporte 054, límite del proveedor, fuente y semáforo) y la decisión |
| Proveedores | 12 proveedores ficticios, su límite, sus 7 alertas y el semáforo |
| Precios de referencia | 12 ítems con precio de referencia y las actividades CIIU que corresponden |
| Municipios | 10 municipios con su código DIVIPOLA y si están en el Reporte 054 (muestra simulada) |
| Facturas | 35 facturas con sus 9 alertas, puntaje, semáforo, estado y resultado esperado |
| Ejemplos | 8 casos explicados paso a paso |
| NITs reales SECOP | Solo en la copia local `centinela_datos_demo_con_nits_reales.xlsx`: empresas reales para pruebas en vivo. No va al repositorio |

Los casos F01 a F32 y A01 a A13 son la base original y no cambiaron. Los casos nuevos (M04, C01, P10 a P12, A14 a A17 y F33 a F35) prueban las reglas que pide el reto oficial y que se acordaron en el tablero. M05, A18 y A19 prueban de dónde sale la plata: el destino de cada aporte, la fuente de cada asignación y el saldo por movimiento. No cambian ninguna factura ni las decisiones A01 a A17.

## Movimientos

| ID | Fecha | Tipo | Monto (COP) | Motivo | Actor | Registro | Respaldo verificado | Cuenta (COP) | Destino | Descuenta de |
|---|---|---|---|---|---|---|---|---|---|---|
| M01 | 2026-08-12 | Entrada | 1.000.000.000 | Presupuesto inicial | UNGRD (público) | Obligatorio | Sí | 1.000.000.000 | Libre | |
| M02 | 2026-09-05 | Entrada | 250.000.000 | Cooperación internacional | Agencia de cooperación (ficticia) | Voluntario | Sí | 250.000.000 | Libre | |
| M03 | 2026-10-01 | Salida | 150.000.000 | Traslado a vivienda | UNGRD (público) | Obligatorio | Sí | −150.000.000 | Libre | M01 |
| M04 | 2026-10-20 | Entrada | 80.000.000 | Aporte privado anunciado | Fundación Techo Seguro (ficticia, privado) | Voluntario | **No** | **0** | Libre | |
| M05 | 2026-10-24 | Entrada | 40.000.000 | Cooperación solo para agua | Fondo de agua de cooperación (ficticio) | Voluntario | Sí | 40.000.000 | **Agua y saneamiento** | |

Presupuesto vigente al final: COP 1.140.000.000. De ellos, COP 1.100.000.000 son libres y se reparten por porcentaje, y COP 40.000.000 (M05) solo suben el tope de agua. M04 queda registrado pero no suma hasta que se verifique su respaldo.

### De dónde salió la plata

Cada asignación lleva su fuente: el aporte que la paga. La aplicación la propone por orden de llegada (el aporte libre más antiguo que tenga saldo) y quien asigna puede cambiarla. Un aporte con destino solo paga asignaciones de su rubro. Una salida, como M03, se descuenta del aporte que nombra.

| Aporte | Cuenta (COP) | Salidas que descuenta (COP) | Asignado con este aporte (COP) | Saldo sin asignar (COP) | Asignaciones que financió |
|---|---|---|---|---|---|
| M01 | 1.000.000.000 | −150.000.000 (M03) | 850.000.000 | **0** | A01 a A04, A06 a A10, A12, A13 y A15 |
| M02 | 250.000.000 | 0 | 20.000.000 | 230.000.000 | A17 |
| M04 | 0 | 0 | 0 | 0 | Ninguna (sin respaldo) |
| M05 | 40.000.000 | 0 | 30.000.000 | 10.000.000 | A18 |

Las asignaciones bloqueadas (A05, A11, A14, A16 y A19) tienen fuente pero no reservan plata de ella. A07 cupo en el tope gracias a M02, pero por orden de llegada la paga M01, que todavía tenía saldo.

## Cambios de porcentaje

| ID | Fecha | Cede | Recibe | Puntos | Aplicó | Revisó después | Estado |
|---|---|---|---|---|---|---|---|
| C01 | 2026-10-26 | Reserva | Salud | 3 | Coordinador de la emergencia | Operador neutral (p. ej., PNUD) | Revisado |

Salud pasa de 15 % a 18 % (tope de 198 millones) y deja de estar sobrecomprometido. La reserva queda en 2 % (22 millones). El cambio aplica con una firma y una segunda persona lo revisa después. Como C01 es del 26 de octubre, no cambia las decisiones anteriores: A11 (5 de octubre) sigue bloqueada.

## Municipios (muestra simulada del Reporte 054)

| DIVIPOLA | Municipio | Departamento | ¿En el Reporte 054? |
|---|---|---|---|
| 27001 | Quibdó | Chocó | Sí |
| 27660 | San José del Palmar | Chocó | Sí |
| 27361 | Istmina | Chocó | Sí |
| 66001 | Pereira | Risaralda | Sí |
| 66170 | Dosquebradas | Risaralda | Sí |
| 76147 | Cartago | Valle del Cauca | Sí |
| 76001 | Cali | Valle del Cauca | Sí |
| 63001 | Armenia | Quindío | Sí |
| 17001 | Manizales | Caldas | Sí |
| 91001 | Leticia | Amazonas | No |

La lista real sale del Reporte Situacional 054 de la UNGRD.

## Precios de referencia

| Código | Ítem | Unidad | Rubro | Precio (COP) | Actividades CIIU que corresponden |
|---|---|---|---|---|---|
| R01 | Colchoneta | unidad | Albergue | 85.000 | 1392, 4649, 4690 |
| R02 | Cobija sencilla | unidad | Albergue | 35.000 | 1392, 4649, 4690 |
| R03 | Carpa familiar para 4 personas | unidad | Albergue | 450.000 | 1392, 4649, 4690 |
| R04 | Agua potable en botellón de 20 L | unidad | Agua y saneamiento | 12.000 | 1104, 3600, 4663, 4690 |
| R05 | Tanque de agua de 1.000 L | unidad | Agua y saneamiento | 420.000 | 1104, 3600, 4663, 4690 |
| R06 | Mercado familiar para 15 días | unidad | Alimentación | 180.000 | 4631, 4711, 4690 |
| R07 | Kit de cocina familiar | unidad | Aseo y no alimentarios | 140.000 | 4645, 4649, 4690 |
| R08 | Kit de aseo familiar | unidad | Aseo y no alimentarios | 95.000 | 4645, 4649, 4690 |
| R09 | Botiquín tipo A | unidad | Salud | 120.000 | 4645, 8621, 8699 |
| R10 | Jornada de atención médica extramural | jornada | Salud | 8.500.000 | 4645, 8621, 8699 |
| R11 | Viaje de camión de carga de 10 t | viaje | Transporte y logística | 1.200.000 | 4923, 5229 |
| R12 | Pañales, paquete de 30 | paquete | Aseo y no alimentarios | 45.000 | 4645, 4649, 4690 |

Los precios y las listas CIIU son valores de ejemplo, no oficiales. En la aplicación vendrían de SECOP II, del instrumento de Atención a Emergencias de Colombia Compra Eficiente o de la tabla de la entidad. La alerta «actividad no corresponde» se dispara si el CIIU del proveedor no está en la lista del ítem facturado.

## Proveedores (fecha de la emergencia: 2026-08-10)

Datos que traerían Croma (RUES, SECOP y SIGEP) y los simulados (RUT y beneficiarios finales):

| ID | Proveedor | NIT | Matrícula | Renovó | Contratos previos | Sanciones | Rep. es servidor | Ingresos (COP) | CIIU | RUT activo | Beneficiarios finales |
|---|---|---|---|---|---|---|---|---|---|---|---|
| P01 | Carpas y Refugios del Pacífico S.A.S. | 999100001 | 2011-03-15 | 2026 | 34 | 0 | No | 2.800.000.000 | 1392 | Sí | Sí |
| P02 | Dotaciones El Descanso S.A.S. | 999100002 | 2008-06-02 | 2026 | 52 | 0 | No | 5.100.000.000 | 4649 | Sí | Sí |
| P03 | Albergues Express S.A.S. | 999100003 | 2026-07-28 | 2026 | 0 | 0 | No | 0 | 4649 | Sí | Sí |
| P04 | Aguas Andinas del Quindío S.A.S. | 999100004 | 2015-01-20 | 2026 | 18 | 0 | No | 1.900.000.000 | 3600 | Sí | Sí |
| P05 | Alimentos del Eje Ltda. | 999100005 | 2012-09-09 | 2026 | 41 | 0 | No | 7.400.000.000 | 4631 | Sí | Sí |
| P06 | Suministros Médicos La Cumbre S.A.S. | 999100006 | 2017-04-03 | 2025 | 9 | 1 | No | 900.000.000 | 4645 | Sí | Sí |
| P07 | Aseo Total del Café S.A.S. | 999100007 | 2019-10-14 | 2026 | 12 | 0 | Sí | 650.000.000 | 4645 | Sí | Sí |
| P08 | Transportes La Montaña S.A.S. | 999100008 | 2010-02-11 | 2026 | 27 | 0 | No | 3.300.000.000 | 4923 | Sí | Sí |
| P09 | Mercados Solidarios S.A.S. | 999100009 | 2025-11-20 | 2025 | 1 | 0 | No | 120.000.000 | 4711 | Sí | Sí |
| P10 | Inversiones Multiservicios del Sur S.A.S. | 999100010 | 2014-05-06 | 2026 | 15 | 0 | No | 2.000.000.000 | 4111 | Sí | Sí |
| P11 | Logística Integral del Centro S.A.S. | 999100011 | 2013-02-18 | 2026 | 22 | 0 | No | 1.500.000.000 | 4923 | Sí | No |
| P12 | Suministros y Aseo del Otún S.A.S. | 999100012 | 2016-07-11 | 2026 | 6 | 0 | No | 800.000.000 | 4649 | Sí | Sí |

Datos de Centinela, límite y resultado:

| ID | Inscripción en Centinela | Zona afectada | Límite (COP) | Comprometido al final (COP) | Alertas | Semáforo |
|---|---|---|---|---|---|---|
| P01 | 2026-08-13 | Sí | 300.000.000 | 150.000.000 | — | Verde |
| P02 | 2026-08-13 | No | 200.000.000 | 95.000.000 | — | Verde |
| P03 | 2026-08-26 | No | 200.000.000 | 30.000.000 | Recién creado, Sin trayectoria, Tamaño atípico | Rojo |
| P04 | 2026-08-13 | Sí | 300.000.000 | 120.000.000 | — | Verde |
| P05 | 2026-08-14 | Sí | 300.000.000 | 120.000.000 | — | Verde |
| P06 | 2026-08-20 | No | 200.000.000 | 170.000.000 | Matrícula sin renovar, Sancionado | Rojo |
| P07 | 2026-08-25 | Sí | 300.000.000 | 45.000.000 | Conflicto de interés | Rojo |
| P08 | 2026-08-30 | No | 200.000.000 | 40.000.000 | — | Verde |
| P09 | 2026-09-05 | No | 200.000.000 | 50.000.000 | Matrícula sin renovar | Amarillo |
| P10 | 2026-08-30 | No | 200.000.000 | 20.000.000 | — | Verde |
| P11 | 2026-10-01 | No | 50.000.000 | 0 | Sin RUT o beneficiarios finales | Amarillo |
| P12 | 2026-10-05 | Sí | 75.000.000 | 60.000.000 | — | Verde |

P09 se matriculó 263 días antes del sismo, así que no es «recién creado». Sale amarillo por no renovar en 2026. P11 sale amarillo porque no tiene beneficiarios finales registrados.

**Límite = 200 millones × 0,25 si se inscribió más de 30 días después del sismo × 1,5 si es de la zona afectada.** P11 se inscribió 52 días después y no es local: 50 millones. P12 es tardío pero local: 75 millones.

El semáforo de la hoja usa lo comprometido al final. Ningún caso cambia si se calcula en la fecha de cada asignación: P03 ya es rojo por recién creado y sin trayectoria antes de que se le comprometa algo.

Ningún proveedor original pasa su límite, así que las decisiones A01 a A13 no cambian.

## Asignaciones

Lo que pide cada solicitud:

| ID | Fecha | Rubro | Proveedor | Monto (COP) | Municipio | Fuente |
|---|---|---|---|---|---|---|
| A01 | 2026-08-14 | Albergue | P01 | 150.000.000 | Quibdó | M01 |
| A02 | 2026-08-15 | Agua y saneamiento | P04 | 60.000.000 | Armenia | M01 |
| A03 | 2026-08-20 | Albergue | P02 | 90.000.000 | Pereira | M01 |
| A04 | 2026-08-22 | Alimentación | P05 | 120.000.000 | Manizales | M01 |
| A05 | 2026-08-28 | Albergue | P03 | 30.000.000 | Cali | M01 |
| A06 | 2026-09-06 | Salud | P06 | 170.000.000 | Cali | M01 |
| A07 | 2026-09-08 | Albergue | P03 | 30.000.000 | Cali | M01 |
| A08 | 2026-09-10 | Aseo y no alimentarios | P07 | 45.000.000 | Dosquebradas | M01 |
| A09 | 2026-09-12 | Transporte y logística | P08 | 40.000.000 | Cartago | M01 |
| A10 | 2026-09-15 | Alimentación | P09 | 50.000.000 | Quibdó | M01 |
| A11 | 2026-10-05 | Salud | P06 | 10.000.000 | Cali | M01 |
| A12 | 2026-10-08 | Agua y saneamiento | P04 | 30.000.000 | Armenia | M01 |
| A13 | 2026-10-09 | Albergue | P02 | 5.000.000 | Pereira | M01 |
| A14 | 2026-10-20 | Transporte y logística | P11 | 60.000.000 | Cali | M01 |
| A15 | 2026-10-21 | Aseo y no alimentarios | P12 | 60.000.000 | Pereira | M01 |
| A16 | 2026-10-22 | Alimentación | P05 | 20.000.000 | Leticia | M02 |
| A17 | 2026-10-23 | Alimentación | P10 | 20.000.000 | Istmina | M02 |
| A18 | 2026-10-25 | Agua y saneamiento | P04 | 30.000.000 | Armenia | M05 |
| A19 | 2026-10-26 | Alimentación | P05 | 10.000.000 | Manizales | M05 |

Lo que debe responder la aplicación, revisión por revisión:

| ID | Presupuesto libre (COP) | % del rubro | Con destino (COP) | Tope (COP) | ¿Cabe en el tope? | ¿Reporte 054? | Límite (COP) | ¿Cabe en el límite? | Saldo de la fuente antes (COP) | ¿La fuente sirve? | Semáforo del proveedor | Decisión | Reserva cupo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A01 | 1.000.000.000 | 25 % | 0 | 250.000.000 | Cabe | Sí | 300.000.000 | Cabe | 1.000.000.000 | Sí | Verde | Aprobada | Sí |
| A02 | 1.000.000.000 | 15 % | 0 | 150.000.000 | Cabe | Sí | 300.000.000 | Cabe | 850.000.000 | Sí | Verde | Aprobada | Sí |
| A03 | 1.000.000.000 | 25 % | 0 | 250.000.000 | Cabe | Sí | 200.000.000 | Cabe | 790.000.000 | Sí | Verde | Aprobada | Sí |
| A04 | 1.000.000.000 | 20 % | 0 | 200.000.000 | Cabe | Sí | 300.000.000 | Cabe | 700.000.000 | Sí | Verde | Aprobada | Sí |
| A05 | 1.000.000.000 | 25 % | 0 | 250.000.000 | No cabe | Sí | 200.000.000 | Cabe | 580.000.000 | Sí | Rojo | **Bloqueada** | No |
| A06 | 1.250.000.000 | 15 % | 0 | 187.500.000 | Cabe | Sí | 200.000.000 | Cabe | 580.000.000 | Sí | Rojo | **En revisión** | Sí |
| A07 | 1.250.000.000 | 25 % | 0 | 312.500.000 | Cabe | Sí | 200.000.000 | Cabe | 410.000.000 | Sí | Rojo | **En revisión** | Sí |
| A08 | 1.250.000.000 | 10 % | 0 | 125.000.000 | Cabe | Sí | 300.000.000 | Cabe | 380.000.000 | Sí | Rojo | **En revisión** | Sí |
| A09 | 1.250.000.000 | 10 % | 0 | 125.000.000 | Cabe | Sí | 200.000.000 | Cabe | 335.000.000 | Sí | Verde | Aprobada | Sí |
| A10 | 1.250.000.000 | 20 % | 0 | 250.000.000 | Cabe | Sí | 200.000.000 | Cabe | 295.000.000 | Sí | Amarillo | Aprobada | Sí |
| A11 | 1.100.000.000 | 15 % | 0 | 165.000.000 | No cabe | Sí | 200.000.000 | Cabe | 95.000.000 | Sí | Rojo | **Bloqueada** | No |
| A12 | 1.100.000.000 | 15 % | 0 | 165.000.000 | Cabe | Sí | 300.000.000 | Cabe | 95.000.000 | Sí | Verde | Aprobada | Sí |
| A13 | 1.100.000.000 | 25 % | 0 | 275.000.000 | Cabe | Sí | 200.000.000 | Cabe | 65.000.000 | Sí | Verde | Aprobada | Sí |
| A14 | 1.100.000.000 | 10 % | 0 | 110.000.000 | Cabe | Sí | 50.000.000 | No cabe | 60.000.000 | Sí | Amarillo | **Bloqueada** | No |
| A15 | 1.100.000.000 | 10 % | 0 | 110.000.000 | Cabe | Sí | 75.000.000 | Cabe | 60.000.000 | Sí | Verde | Aprobada | Sí |
| A16 | 1.100.000.000 | 20 % | 0 | 220.000.000 | Cabe | No | 300.000.000 | Cabe | 250.000.000 | Sí | Verde | **Bloqueada** | No |
| A17 | 1.100.000.000 | 20 % | 0 | 220.000.000 | Cabe | Sí | 200.000.000 | Cabe | 250.000.000 | Sí | Verde | Aprobada | Sí |
| A18 | 1.100.000.000 | 15 % | 40.000.000 | 205.000.000 | Cabe | Sí | 300.000.000 | Cabe | 40.000.000 | Sí | Verde | Aprobada | Sí |
| A19 | 1.100.000.000 | 20 % | 0 | 220.000.000 | Cabe | Sí | 300.000.000 | Cabe | 10.000.000 | No | Verde | **Bloqueada** | No |

«Con destino» son los aportes con destino al rubro que ya llegaron en esa fecha. El tope de agua desde el 24 de octubre es 15 % × 1.100 millones + 40 millones de M05 = 205 millones. «Saldo de la fuente antes» descuenta solo las asignaciones anteriores que reservaron cupo: por eso A06 ve el mismo saldo que A05, que se bloqueó.

La historia que cuentan:

- **A05:** el albergue ya tenía 240 millones de un tope de 250. Los 30 millones no caben.
- **A07:** entran 250 millones y el tope sube a 312,5 millones. La misma solicitud ya cabe, pero el proveedor está en rojo: queda en revisión.
- **A11:** salen 150 millones y el tope de salud baja a 165. Salud ya tenía 170 comprometidos: queda sobrecomprometido y bloquea lo nuevo.
- **A14:** hay cupo en el rubro, pero el transportador se inscribió el 1 de octubre, más de 30 días después del sismo. Su límite es 50 millones y pide 60: se bloquea.
- **A15:** el proveedor también es tardío, pero es de la zona afectada: su límite es 75 millones y los 60 caben. Con esta asignación, Aseo llega a 105 de 110 millones (95 %) y queda **En alerta**.
- **A16:** hay cupo y el proveedor está en verde, pero Leticia no está en el Reporte 054: se bloquea.
- **A18:** llegan 40 millones de cooperación solo para agua (M05). El tope de agua sube a 205 millones y ningún otro rubro cambia. La asignación de 30 millones se paga con M05 y a ese aporte le quedan 10 millones.
- **A19:** se pide pagar alimentación con M05. Hay cupo en el rubro, pero esa fuente solo financia agua: se bloquea.

## Facturas

| ID | Fecha | Prov. | Rubro | Cant. | Precio (COP) | Valor (COP) | Alertas | Puntaje | Estado |
|---|---|---|---|---|---|---|---|---|---|
| F01 | 2026-08-20 | P04 | Agua | 2.000 | 12.000 | 24.000.000 | — | 0 | Para pago |
| F02 | 2026-08-25 | P01 | Albergue | 120 | 450.000 | 54.000.000 | — | 0 | Para pago |
| F03 | 2026-08-28 | P05 | Alimentación | 250 | 180.000 | 45.000.000 | — | 0 | Para pago |
| F04 | 2026-08-29 | P02 | Albergue | 300 | 85.000 | 25.500.000 | — | 0 | Para pago |
| F05 | 2026-09-02 | P01 | Albergue | 400 | 85.000 | 34.000.000 | — | 0 | Para pago |
| F06 | 2026-09-03 | P01 | Albergue | 400 | 85.000 | 34.000.000 | Repetida (mismo número que F05) | 50 | Retenida |
| F07 | 2026-09-05 | P04 | Agua | 40 | 420.000 | 16.800.000 | — | 0 | Para pago |
| F08 | 2026-09-08 | P06 | Salud | 300 | 120.000 | 36.000.000 | Proveedor en rojo | 50 | Retenida |
| F09 | 2026-09-10 | P02 | Albergue | 600 | 35.000 | 21.000.000 | — | 0 | Para pago |
| F10 | 2026-09-12 | P03 | Albergue | 40 | 450.000 | 18.000.000 | Proveedor en rojo | 50 | Retenida |
| F11 | 2026-09-14 | P08 | Transporte | 15 | 1.200.000 | 18.000.000 | — | 0 | Para pago |
| F12 | 2026-09-18 | P05 | Alimentación | 200 | 180.000 | 36.000.000 | — | 0 | Para pago |
| F13 | 2026-09-18 | P05 | Alimentación | 200 | 180.000 | 36.000.000 | Repetida (mismo valor y fecha que F12) | 50 | Retenida |
| F14 | 2026-09-20 | P01 | Albergue | 800 | 35.000 | 28.000.000 | — | 0 | Para pago |
| F15 | 2026-09-20 | P06 | Salud | 8 | 8.500.000 | 68.000.000 | Proveedor en rojo | 50 | Retenida |
| F16 | 2026-09-22 | P09 | Alimentación | 150 | 180.000 | 27.000.000 | — | 0 | Para pago |
| F17 | 2026-09-25 | P02 | Albergue | 200 | 144.500 | 28.900.000 | Sobreprecio de 70 % | 50 | Retenida |
| F18 | 2026-09-28 | P02 | Albergue | 100 | 35.000 | 3.500.000 | Sin constancia | 25 | En revisión |
| F19 | 2026-10-02 | P07 | Aseo | 250 | 95.000 | 23.750.000 | Proveedor en rojo | 50 | Retenida |
| F20 | 2026-10-03 | P08 | Transporte | 14 | 1.200.000 | 16.800.000 | — | 0 | Para pago |
| F21 | 2026-10-06 | P09 | Alimentación | 100 | 180.000 | 18.000.000 | — | 0 | Para pago |
| F22 | 2026-10-07 | P02 | Albergue | 300 | 35.000 | 10.500.000 | — | 0 | Para pago |
| F23 | 2026-10-09 | P07 | Aseo | 200 | 45.000 | 9.000.000 | Proveedor en rojo | 50 | Retenida |
| F24 | 2026-10-10 | P03 | Albergue | 200 | 35.000 | 7.000.000 | Proveedor en rojo | 50 | Retenida |
| F25 | 2026-10-12 | P04 | Agua | 1.500 | 17.400 | 26.100.000 | Sobreprecio de 45 % | 43 | Retenida |
| F26 | 2026-10-14 | P09 | Alimentación | 25 | 180.000 | 4.500.000 | — | 0 | Para pago |
| F27 | 2026-10-15 | P04 | Agua | 40 | 420.000 | 16.800.000 | Repetida (mismo CUFE que F07) | 50 | Retenida |
| F28 | 2026-10-18 | P04 | Agua | 300 | 16.200 | 4.860.000 | Sobreprecio de 35 % | 38 | En revisión |
| F29 | 2026-10-20 | P08 | Transporte | 6 | 1.200.000 | 7.200.000 | Supera lo asignado (18 + 16,8 + 7,2 > 40 millones) | 30 | En revisión |
| F30 | 2026-10-22 | P04 | Agua | 100 | 12.000 | 1.200.000 | — | 0 | Para pago |
| F31 | 2026-10-23 | P02 | Albergue | 220 | 85.000 | 18.700.000 | — | 0 | Para pago |
| F32 | 2026-10-25 | P02 | Albergue | 220 | 85.000 | 18.700.000 | Compra partida (con F31: 37,4 > 20 millones) | 40 | Retenida |
| F33 | 2026-10-26 | P10 | Alimentación | 100 | 180.000 | 18.000.000 | Actividad no corresponde (CIIU 4111, construcción, vendiendo mercados) | 30 | En revisión |
| F34 | 2026-10-27 | P12 | Aseo | 200 | 45.000 | 9.000.000 | Compra duplicada entre actores (la Fundación compra pañales para Dosquebradas; la UNGRD ya los compró el 9 de octubre en F23) | 30 | En revisión |
| F35 | 2026-10-28 | P12 | Aseo | 300 | 95.000 | 28.500.000 | Entrega parcial (se recibieron 210 de 300) | 40 | Retenida |

Datos de entrada que usan las reglas (número y CUFE para las repetidas, ítem para el precio y la actividad, municipio y entidad para la compra duplicada, recibido y cantidad para la constancia y la entrega parcial):

| ID | NIT | Número | Ítem | Municipio de entrega | Entidad que compra | Recibido (032) | Cantidad recibida | CUFE (ficticio) |
|---|---|---|---|---|---|---|---|---|
| F01 | 999100004 | AA-2201 | R04 | Armenia | UNGRD (coordinador) | Sí | 2.000 | cufe-7f21 |
| F02 | 999100001 | CR-0911 | R03 | Quibdó | UNGRD (coordinador) | Sí | 120 | cufe-1a02 |
| F03 | 999100005 | AE-5530 | R06 | Manizales | UNGRD (coordinador) | Sí | 250 | cufe-3c44 |
| F04 | 999100002 | DD-1180 | R01 | Pereira | UNGRD (coordinador) | Sí | 300 | cufe-9b10 |
| F05 | 999100001 | CR-0915 | R01 | Quibdó | UNGRD (coordinador) | Sí | 400 | cufe-1a07 |
| F06 | 999100001 | CR-0915 | R01 | Quibdó | UNGRD (coordinador) | Sí | 400 | cufe-1a19 |
| F07 | 999100004 | AA-2214 | R05 | Armenia | UNGRD (coordinador) | Sí | 40 | cufe-7f30 |
| F08 | 999100006 | SM-0042 | R09 | Cali | UNGRD (coordinador) | Sí | 300 | cufe-5d01 |
| F09 | 999100002 | DD-1192 | R02 | Pereira | UNGRD (coordinador) | Sí | 600 | cufe-9b22 |
| F10 | 999100003 | AX-0001 | R03 | Cali | UNGRD (coordinador) | Sí | 40 | cufe-0e01 |
| F11 | 999100008 | TM-3310 | R11 | Cartago | UNGRD (coordinador) | Sí | 15 | cufe-8a11 |
| F12 | 999100005 | AE-5561 | R06 | Manizales | UNGRD (coordinador) | Sí | 200 | cufe-3c51 |
| F13 | 999100005 | AE-5562 | R06 | Manizales | UNGRD (coordinador) | Sí | 200 | cufe-3c52 |
| F14 | 999100001 | CR-0930 | R02 | Quibdó | UNGRD (coordinador) | Sí | 800 | cufe-1a33 |
| F15 | 999100006 | SM-0047 | R10 | Cali | UNGRD (coordinador) | Sí | 8 | cufe-5d09 |
| F16 | 999100009 | MS-0104 | R06 | Quibdó | UNGRD (coordinador) | Sí | 150 | cufe-6f02 |
| F17 | 999100002 | DD-1210 | R01 | Pereira | UNGRD (coordinador) | Sí | 200 | cufe-9b40 |
| F18 | 999100002 | DD-1215 | R02 | Pereira | UNGRD (coordinador) | No | — | cufe-9b44 |
| F19 | 999100007 | AT-0761 | R08 | Dosquebradas | UNGRD (coordinador) | Sí | 250 | cufe-4b12 |
| F20 | 999100008 | TM-3342 | R11 | Cartago | UNGRD (coordinador) | Sí | 14 | cufe-8a19 |
| F21 | 999100009 | MS-0117 | R06 | Quibdó | UNGRD (coordinador) | Sí | 100 | cufe-6f09 |
| F22 | 999100002 | DD-1222 | R02 | Pereira | UNGRD (coordinador) | Sí | 300 | cufe-9b51 |
| F23 | 999100007 | AT-0779 | R12 | Dosquebradas | UNGRD (coordinador) | Sí | 200 | cufe-4b20 |
| F24 | 999100003 | AX-0004 | R02 | Cali | UNGRD (coordinador) | Sí | 200 | cufe-0e03 |
| F25 | 999100004 | AA-2240 | R04 | Armenia | UNGRD (coordinador) | Sí | 1.500 | cufe-7f44 |
| F26 | 999100009 | MS-0121 | R06 | Quibdó | UNGRD (coordinador) | Sí | 25 | cufe-6f12 |
| F27 | 999100004 | AA-2251 | R05 | Armenia | UNGRD (coordinador) | Sí | 40 | cufe-7f30 |
| F28 | 999100004 | AA-2260 | R04 | Armenia | UNGRD (coordinador) | Sí | 300 | cufe-7f52 |
| F29 | 999100008 | TM-3377 | R11 | Cartago | UNGRD (coordinador) | Sí | 6 | cufe-8a27 |
| F30 | 999100004 | AA-2266 | R04 | Armenia | UNGRD (coordinador) | Sí | 100 | cufe-7f58 |
| F31 | 999100002 | DD-1230 | R01 | Pereira | UNGRD (coordinador) | Sí | 220 | cufe-9b60 |
| F32 | 999100002 | DD-1231 | R01 | Pereira | UNGRD (coordinador) | Sí | 220 | cufe-9b61 |
| F33 | 999100010 | IM-2210 | R06 | Istmina | UNGRD (coordinador) | Sí | 100 | cufe-a101 |
| F34 | 999100012 | SO-0031 | R12 | Dosquebradas | Fundación Techo Seguro (ficticia) | Sí | 200 | cufe-c201 |
| F35 | 999100012 | SO-0032 | R08 | Pereira | UNGRD (coordinador) | Sí | 210 | cufe-c202 |

Las facturas F01 a F33 y F35 son de la UNGRD y se entregan en el municipio de la asignación de su proveedor. Solo F35 recibió menos de lo facturado, y F18 no tiene recibido.

F34 la compra la Fundación Techo Seguro con su propia plata, no con el fondo. Está en la hoja para probar la compra duplicada entre actores. El cuadre por rubro cuenta todo lo que se registra en la plataforma para ese rubro, quienquiera que compre. Como F34 queda En revisión, no cambia lo que queda para pago. Que M04 no tenga respaldo verificado tampoco la afecta: M04 es un aporte al fondo, y F34 no se paga con él.

Resultado: **17 para pago, 5 en revisión y 13 retenidas.** La base original sola (F01 a F32) sigue dando 17, 3 y 12.

## Cuadre final por rubro

| Rubro | % vigente | Tope (COP) | Comprometido (COP) | Saldo para asignar (COP) | Facturado (COP) | Para pago (COP) | En revisión o retenido (COP) | Estado |
|---|---|---|---|---|---|---|---|---|
| Agua y saneamiento | 15 % + M05 | 205.000.000 | 120.000.000 | 85.000.000 | 89.760.000 | 42.000.000 | 47.760.000 | Abierto |
| Albergue | 25 % | 275.000.000 | 275.000.000 | 0 | 301.800.000 | 191.700.000 | 110.100.000 | Bloqueado |
| Alimentación | 20 % | 220.000.000 | 190.000.000 | 30.000.000 | 184.500.000 | 130.500.000 | 54.000.000 | Abierto |
| Salud | 18 % | 198.000.000 | 170.000.000 | 28.000.000 | 104.000.000 | 0 | 104.000.000 | Abierto |
| Aseo y no alimentarios | 10 % | 110.000.000 | 105.000.000 | 5.000.000 | 70.250.000 | 0 | 70.250.000 | En alerta |
| Transporte y logística | 10 % | 110.000.000 | 40.000.000 | 70.000.000 | 42.000.000 | 34.800.000 | 7.200.000 | Abierto |
| Reserva | 2 % | 22.000.000 | 0 | 22.000.000 | 0 | 0 | 0 | Abierto |
| **Total** | **100 %** | **1.140.000.000** | **900.000.000** | **240.000.000** | **792.310.000** | **399.000.000** | **393.310.000** |  |

En albergue se facturaron COP 301,8 millones contra un tope de 275, pero solo COP 191,7 millones quedan para pago. Ese es el control funcionando. Lo que queda para pago no cambia con los casos nuevos: COP 399 millones. M05 y A18 solo suben el tope y lo comprometido de agua.

## Cómo usar estos casos en el código

1. Conviertan las tablas de arriba (o las pestañas de la hoja) en `tests/fixtures/*.json`.
2. Una prueba por factura: alertas, puntaje, semáforo y estado.
3. Una prueba por asignación: «¿Cabe en el tope?», «¿En el Reporte 054?», «¿Cabe en el límite?», «¿La fuente sirve?» y decisión.
4. Una prueba del cuadre total y de los estados de los rubros.
5. Una prueba del presupuesto con M04: un aporte sin respaldo verificado no suma.
6. Una prueba de C01: el porcentaje de un rubro en una fecha es el inicial más los cambios hasta esa fecha.
7. Una prueba de la fuente: el saldo de cada aporte (M01 queda en 0, M02 en 230 millones, M05 en 10 millones), la fuente propuesta por orden de llegada y el bloqueo de A19.
8. Comparen decisiones y cifras, no el texto del «Por qué»: la hoja escribe las cifras con coma de miles y la aplicación las escribe con punto.
9. Las reglas que siguen marcadas **[nueva]** en [03-logica-de-negocio.md](03-logica-de-negocio.md) necesitan casos propios antes de construirlas. Estos van como pruebas aparte, sin tocar la hoja:

| Prueba | Qué se prueba | Resultado esperado |
|---|---|---|
| U1 | F01 (Para pago, puntaje 0) con un CUFE que la DIAN simulada no reconoce | Suma 100 por «no existe en la DIAN»: Retenida |
| U2 | Las 35 facturas de la semilla con la DIAN simulada | Ninguna suma por «no existe en la DIAN»; los resultados de la tabla no cambian |
| U3 | Control interno activa la vía urgente sobre una factura Retenida | Pasa a Para pago, con la marca y la justificación; sigue con sus alertas |
| U4 | Otra persona de control interno confirma la vía urgente | Marca «Vía urgente confirmada» |
| U5 | La revisión rechaza una vía urgente ya pagada | Pagada con observación y un pendiente de recobro; el pago no se borra |
| U6 | Quien activó la vía urgente intenta revisarla | Se rechaza por separación de funciones |
| U7 | Control interno aprueba A06 (En revisión) | Queda Aprobada; el cupo ya estaba reservado |
| U8 | La coordinadora que asignó intenta decidir A06 | Se rechaza por separación de funciones |

Pruebas del 13 de diciembre de 2026, también aparte de la hoja (`tests/presupuesto.test.ts` y `tests/eventos.test.ts`):

| Prueba | Qué se prueba | Resultado esperado |
|---|---|---|
| P1 | La coordinadora registra una entrada sin respaldo | Queda «Sin respaldo» y el fondo no cambia |
| P2 | Control interno verifica ese respaldo con su soporte | Suma al fondo desde la fecha de la verificación; quien lo registró no puede verificarlo |
| P3 | Una salida mayor que lo que su aporte cuenta en el fondo | Se rechaza. Sin aporte de origen, también |
| P4 | Un cambio de porcentaje que deja en negativo al rubro que cede, o entre el mismo rubro | Se rechaza |
| P5 | Un cambio válido con justificación, y su revisión posterior | Aplica al instante; lo revisa otra persona, nunca quien lo aplicó |
| P6 | Una asignación financiada con un aporte creado en la demo | Usa su saldo y aparece en «De dónde salió la plata» |
| E1 | Confirmar una entrega sin el nombre de quien entrega o de quien recibe | Se rechaza: el acta necesita las tres firmas |
| E2 | Confirmar con las firmas | Guarda nombres y trazos, y la traza nombra a quienes firmaron. No se puede confirmar dos veces |
| E3 | Un trazo que no es un camino de puntos, o de más de 4.000 caracteres | El esquema lo rechaza |
| I1 | Se inscribe la empresa con trayectoria, de la zona (NIT ficticio 999200001) | Queda como P13, en verde, con límite de 75 millones (200 M × 25 % por tardía × 150 % por local) |
| I2 | Empresa creada tres semanas antes del sismo y sin contratos | Rojo, límite de 50 millones; se inscribe y sus asignaciones quedan «En revisión» |
| I3 | Empresa que no renueva la matrícula desde 2024 | Amarillo |
| I4 | Empresa que no está registrada en el SECOP | No se inscribe: «Para inscribirse, la empresa ya debe estar registrada como proveedor en el SECOP.» |
| I5 | El SECOP no respondió | El requisito no se da por cumplido y se anota «la fuente no respondió» |
| I6 | Inscribe pagos o el revisor (la coordinadora y control interno sí pueden), el correo no es válido, el NIT ya está o la matrícula es futura | Se rechaza con su mensaje |
| I7 | Una empresa real con todo en regla en RUES y SECOP | Amarillo: la DIAN no se consulta todavía, y lo que falta cuenta como alerta |
| I8 | Una asignación de 60 millones al proveedor recién inscrito con límite de 50 | Bloqueada |
