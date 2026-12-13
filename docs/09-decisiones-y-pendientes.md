# 09 · Decisiones y pendientes

Este archivo registra lo que el equipo ya decidió y por qué, para no volver a discutirlo, y lo que falta resolver. Cada decisión nueva se agrega arriba de su tabla con su fecha.

## Decisiones

| Fecha | Decisión | Por qué |
|---|---|---|
| 2026-12-13 | El revisor cuenta a ciegas: el campo empieza vacío y lo facturado se ve solo después de su conteo; antes ve la cantidad de la orden, si la asignación la trae | Veía como «esperada» la cantidad de la factura y el campo venía lleno con ella: su conteo copiaba lo que dijo el proveedor |
| 2026-12-13 | Control del gasto y el tablero público muestran el porcentaje del gasto con sus cuatro soportes: proveedor validado, rubro aprobado, factura en la DIAN y recibido | Es la métrica de éxito del reto (meta 100 %); antes solo se veía fila por fila en «Trazabilidad» |
| 2026-12-13 | El tablero público no nombra a un proveedor con alertas hasta que control interno revise una de sus asignaciones | Mostraba con nombre y «Riesgo alto» a tres proveedores sin revisión, en contra del doc 02 y de la Ley 1581. Los amarillos aprobados solos tampoco se nombran: su alerta nadie la ha mirado |
| 2026-12-13 | La IA (Claude, solo en el servidor) sugiere el ítem de referencia al cargar la factura y resume el hallazgo a pedido; no ve nombres ni NIT | El reto pide IA y ningún archivo la usaba. Se construye lo que el doc 05 ya definía, sin tocar el motor de reglas |
| 2026-12-13 | El doc 08 deja de decir que la factura se verifica en la DIAN en vivo | En la demo esa respuesta la marca quien carga la factura. Decirlo en el video sería falso |
| 2026-12-13 | Los precios de referencia siguen saliendo de la hoja, no del SECOP | Los contratos de SECOP traen el valor total y no el precio por unidad; derivarlo sin la cantidad daría referencias falsas. Se dice de frente en el doc 08 |
| 2026-12-13 | El semáforo del proveedor se evalúa en cada asignación y en la fecha de cada factura | Calculado con lo comprometido al final, una asignación nueva cambiaba hacia atrás decisiones ya tomadas. Es el punto difícil del reto: cómo se recalcula el cupo sin deshacer lo anterior |
| 2026-12-13 | La factura cobra una asignación; contra una En revisión se factura pero no se paga | El rubro y el municipio salían de lo que escribiera el contratista. Bloquear la carga frenaba la entrega; bloquear el pago mantiene el control previo |
| 2026-12-13 | Una entrega parcial liberada se paga solo por lo recibido; la diferencia queda como nota crédito pendiente | En la revisión por roles, F35 (210 de 300 kits) se liberó «por lo entregado» y se giraron los 28,5 millones completos. El reto pide cuadrar cada peso con su recibido |
| 2026-12-13 | La segunda firma de Pagos se pone en el expediente, con nota propia y confirmación | Desde la bandeja se firmaba con un clic y se copiaba la nota de control interno: la doble firma parecía un sello |
| 2026-12-13 | La bandeja de control interno incluye los repartos por revisar y los aportes sin respaldo | El reto pide que cada cambio de topes quede registrado y auditable, y esas revisiones no le aparecían a nadie |
| 2026-12-13 | La entrega se confirma con un acta de tres firmas: revisor, representante del proveedor en el sitio y quien recibe por la comunidad | Así está en el lienzo de Jean Pierre y lo pidió el equipo al revisar el rol. Antes estaba fuera del MVP. La firma del revisor es su usuario; las otras dos llevan nombre obligatorio y trazo opcional, para que se pueda firmar sin dibujar |
| 2026-12-13 | La coordinadora registra entradas y salidas del fondo; el respaldo lo verifica otra persona y el aporte cuenta desde esa verificación | Sin esto el presupuesto de la demo no se podía mover. Separa a quien anuncia la plata de quien comprueba que existe |
| 2026-12-13 | Los cambios de porcentaje se validan y los revisa control interno en la demo | Cierra el pendiente del motor. No hay usuario del operador en la demo; el doc 03 sigue nombrando al operador para la operación real |
| 2026-12-13 | Módulo «Movimientos» aparte de «Presupuesto», con detalle por movimiento | En una sola pantalla no se entendía qué era un movimiento ni dónde se editaba el presupuesto |
| 2026-12-13 | Migas de pan, ayuda de término, botón de copiar y fila clicable en todas las vistas | Revisión con ojos de alguien nuevo: no sabía cómo volver, qué significaba «fuente» ni cómo copiar un NIT |
| 2026-12-13 | Pantalla de carga completa en la simulación | El evaluador veía pasar filas sin saber qué hacía Centinela por detrás |
| 2026-12-13 | Fotos de ejemplo de dominio público en el historial de entregas | Ilustran la evidencia sin usar fotos de personas ni de una emergencia real. Créditos en `public/evidencias/CREDITOS.md` |
| 2026-12-12 | Aspecto de plataforma: encabezado fijo, menú lateral con íconos de línea, fondo gris claro y tarjetas blancas (esquinas de 8 px, sombra leve). Tablas en tarjeta con orden y paginación (TanStack Table), fichas para los códigos y píldoras para el semáforo. Acento azul institucional y bandas en marino, con amarillo y rojo de la bandera como señales y un filo tricolor bajo el encabezado. Marca y favicon propios: un escudo con una «C» que hace de ojo vigía. Reemplaza al aspecto de libro contable y a la paleta de cobalto y tinta | Las tablas se veían pegadas de una hoja de cálculo y el conjunto no se leía como plataforma; el cobalto tiraba a morado. Se tomó como referencia la estructura de otra plataforma del equipo, con colores y letras propios. Se conservan la cifra protagonista (más pequeña), la cuenta del fondo, las barras por rubro y la palabra en cada estado |
| 2026-12-12 | Letras: Archivo (condensada y pesada en titulares, normal en el cuerpo) y Spline Sans Mono para cifras y códigos. Reemplazan a IBM Plex Sans e IBM Plex Mono | IBM Plex se veía genérica. Se probó Atkinson Hyperlegible y se descartó: su cero con barra ensucia los montos, que son casi todo ceros |
| 2026-12-12 | Paleta de alto contraste: fondo blanco, tinta negra, acento cobalto y una señal amarilla sobre tinta; el semáforo conserva sus tres colores, más saturados, y su palabra. La barra superior y el titular van en banda de tinta | El papel crema con azul apagado se veía pálido, plano y genérico. Los valores viejos del doc 06 y del `CLAUDE.md` quedan reemplazados; lo demás (letras, esquinas, sin sombras ni degradados) no cambia |
| 2026-12-12 | La portada ofrece «Simular la emergencia»: la semilla en orden de fecha con el resultado del motor, y al final la entrada por rol con sus pendientes. Cada rol abre con un recorrido de tres pasos | Un evaluador que llega sin contexto no sabe qué pasó ni por dónde entrar. La simulación no guarda ni decide: solo muestra lo que el motor ya calculó |
| 2026-12-12 | Aspecto de libro contable: sin cajas, una cifra protagonista con línea contable, semáforo como pestaña y marca de margen, barras por rubro en una misma escala con la marca del tope, folio en cada página y fuente al pie. Se quita el rótulo «Datos sintéticos»; queda la nota «Datos de demostración, ficticios» al pie | El tablero de tarjetas iguales se veía genérico. El doc 06 ya pedía libro contable y periodismo de datos; los colores, las letras y la palabra del semáforo no cambian |
| 2026-12-12 | Las pantallas siguen la estructura del lienzo de wireframes (menú de gobierno, cuatro cifras, barras apiladas por rubro, bandeja con nivel, caso, valor y firmas, expediente con hallazgo y verificación paso a paso) con los colores, letras y semáforo de este doc 06. El inicio de control interno pasa a «Pendientes» y «Control» es el tablero del gasto | La app se parecía más a un documento que a una aplicación. El lienzo da la forma; el doc 06 manda en estilo, reglas y cifras. Donde el lienzo dice «orden de compra», la app dice «asignación» |
| 2026-12-12 | Las decisiones se guardan como eventos en `decisiones` (Supabase), una corrida por navegador. El estado se reconstruye con el motor; nada se guarda calculado | Es lo que pide el doc 05: solo inserciones y saldos calculados. Con una corrida por navegador, dos jurados probando a la vez no se pisan, y reiniciar no borra nada |
| 2026-12-12 | Solo el servidor escribe en Supabase y vuelve a aplicar las reglas antes de guardar. Sin Supabase configurado, la demo guarda en el navegador | Así una llamada directa a la API no salta la separación de funciones. Mientras no haya autenticación, el «quién» lo declara el botón de rol de la portada (usuarios de demo sin contraseña) |
| 2026-12-12 | Validaciones nuevas al guardar: la cantidad recibida no pasa de la facturada, una entrega se confirma una sola vez, y cada contratista carga solo facturas de su proveedor y con su NIT | No estaban escritas en el doc 03. Sin ellas, un evento podía dejar la demo en un estado imposible |
| 2026-12-12 | El tope del sobreprecio (50), el medio punto por punto porcentual y el puntaje máximo (100) son parámetros, no números en el código | Ningún umbral va en el código. Estaban en el texto y en la fórmula de la hoja, no como filas |
| 2026-12-12 | Los mensajes de la asignación escriben «COP» en todos los montos | El ejemplo del límite del proveedor no lo llevaba; el código lo pone siempre |
| 2026-12-12 | Una asignación En revisión que control interno rechaza queda «Rechazada» y libera el cupo y el saldo de la fuente | El documento decía que se liberaba, pero no nombraba el estado |
| 2026-12-12 | Repositorio `centinela/`: `docs/`, `datos/centinela_datos_demo.xlsx`, `herramientas/` (generador de la hoja y extractor de casos), `lib/reglas/` y `tests/` | El motor y sus pruebas leen los casos de `tests/fixtures/`, que salen de la hoja |
| 2026-12-12 | Vía urgente: la activa control interno sobre una factura Retenida, con justificación pública; pasa a Para pago y sigue en rojo. Otra persona de control interno la revisa en 48 horas. Si la rechaza ya pagada, queda «Pagada con observación» y se abre un recobro; el pago no se deshace | Lo vital no espera, la alerta no se borra y nada se borra. Pruebas U3 a U6 en [07-casos-de-prueba.md](07-casos-de-prueba.md) |
| 2026-12-12 | Las asignaciones En revisión (proveedor en rojo) las decide control interno, nunca la coordinadora que asignó | Separación de funciones. Pruebas U7 y U8 |
| 2026-12-12 | La asignación lleva ítem, cantidad y precio unitario opcionales. El contratista elige la asignación al cargar la factura, y cada factura lleva un solo ítem | El revisor en terreno necesita la cantidad esperada. Las reglas y los 35 casos no cambian |
| 2026-12-12 | «No existe en la DIAN» suma 100 puntos. «Sin datos financieros», «datos compartidos» y «cuenta cambiada» son avisos sin puntos en el MVP | Es la regla que se ve en la demo. Las otras tres no tienen casos ni datos confirmados en el RUES |
| 2026-12-12 | La IA sugiere el ítem de referencia desde la descripción del XML y resume el expediente. Una persona confirma el ítem, y la IA nunca decide ni cambia un puntaje | Cumple «la IA extrae datos» sin volver aleatorio al motor de reglas |
| 2026-12-12 | Cifras del pitch: 84 % de contratos directos y $58,29 billones (reto), y 1.243 contratos, de 275.000 a 289.000 millones, con el 77 % del valor por urgencia manifiesta (consulta propia). No se usan 1.871 contratos ni $401.207 millones | Solo cifras con fuente verificada |
| 2026-12-12 | El guion del video dura 90 segundos | El evento admite hasta 2 minutos y el reto sugiere de 1 a 1,5 |
| 2026-12-12 | Al repositorio van `centinela-docs/`, `centinela_datos_demo.xlsx`, `hoja_centinela.py` y `cachear_valores.py`. No van la copia con NIT reales, `lupa_previa_datos_demo.xlsx`, `probar_lupa.py`, `probar_validacion.py`, las versiones v1 a v3 de la hoja ni los JSON de SECOP | Los que no van tienen NIT o nombres de empresas reales, o ya no se usan. Sujeto al permiso de la organización |
| 2026-12-12 | El sobreprecio se mide contra la mediana del precio unitario del ítem en SECOP II, no contra el percentil 75 | La mediana es la cifra que entiende cualquiera y no infla la referencia con los contratos más caros. El lienzo de Jean Pierre usaba el P75 y el prototipo de Wally la mediana |
| 2026-12-12 | El prototipo de referencia es el lienzo de Jean Pierre, [«Centinela · Presupuesto y alertas»](https://claude.ai/artifact/HRnveUVkPXDuXX1eEJWA2r). El prototipo inicial de Wally ya no se usa | Es el más completo (68 pantallas, cuatro tipos de usuario) y el que el equipo eligió |
| 2026-12-12 | «Revisor» es quien verifica la entrega en terreno, como en el lienzo de Jean Pierre. Quien decide sobre las alertas se llama «control interno» | Los dos prototipos usaban «revisor» para cosas distintas. Un nombre por rol evita confusiones en pantallas, pruebas y video |
| 2026-12-12 | El plazo de la bandeja de control interno es de 48 horas (antes 4), igual que la revisión de la vía urgente. Si nadie decide en ese plazo, la alerta pasa a la siguiente persona de control interno | Un plazo realista para control interno en una emergencia, y uno solo para recordar |
| 2026-12-12 | Los roles son los del lienzo de Jean Pierre: coordinadora (absorbe administración y compras), contratista (se inscribe con su NIT y carga su factura), revisor (verifica en terreno) y control interno (decide sobre las alertas). Pagos y el operador se mantienen para la separación de funciones | El lienzo muestra mejor cómo trabaja cada persona. Pagos y el operador firman lo que nadie puede hacer solo |
| 2026-12-12 | En diseño, reglas y cifras manda la documentación: el lienzo se ajusta a [06-diseno.md](06-diseno.md), [03-logica-de-negocio.md](03-logica-de-negocio.md) y la hoja | Un solo criterio para que la aplicación, las pruebas y el video no se contradigan |
| 2026-12-12 | Los casos de prueba son los de este repositorio: 35 facturas (F01 a F35) y 19 asignaciones (A01 a A19), con la hoja `centinela_datos_demo.xlsx`. La tabla «Casos de prueba (32)» del Miro (C01 a C32, reglas R1 a R10) queda como borrador y no se usa | Las pruebas en Vitest, la demo y el video tienen que usar los mismos datos. Este set ya cubre las reglas del reto oficial, el presupuesto por rubro y la fuente de cada asignación |
| 2026-12-12 | Las facturas entran por XML o por CUFE. La lectura de PDF queda fuera del MVP | La factura electrónica ya trae sus datos en el XML y se verifica en la DIAN con el CUFE. Leer PDF suma trabajo y errores sin cambiar ninguna regla |
| 2026-12-12 | Los cambios de porcentaje entre rubros aplican con una firma y se revisan después. Los cambios de parámetros siguen con dos firmas antes de aplicar | El reto pide reasignar rápido. Dos firmas antes frenarían compras urgentes; la revisión posterior y el registro público mantienen el control |
| 2026-12-12 | Cada asignación lleva su fuente (el aporte que la paga). Por defecto, el aporte libre más antiguo con saldo; los aportes con destino solo pagan su rubro | Para saber de qué movimiento salió cada peso y rendir cuentas a cooperación y privados. Probado con M05, A18 y A19 |
| 2026-12-12 | Stack: Next.js en Vercel, Supabase, Resend. ClickHouse es opcional | Interfaz y API en un proyecto. Datos, autenticación y archivos en una cuenta. ClickHouse patrocina, pero no es obligatorio |
| 2026-12-12 | Demo con datos mixtos: cifras del sismo en SECOP y validación en vivo de un NIT, reales; proveedores (NIT 999…), asignaciones y facturas de la demo, simulados | Las facturas de la emergencia no son públicas, y el repositorio no nombra empresas reales |
| 2026-12-12 | Pagos manuales o por CSV en el MVP | SIIF Nación no está en Croma ni tiene datos abiertos conocidos |
| 2026-12-12 | Centinela se presenta como complemento de Colombia Compra y la Contraloría, no como competencia | Cubre el hueco del pago. Muestra que el equipo conoce el ecosistema |
| 2026-12-12 | «Supera lo asignado» cuenta lo que ya está para pago **o pagado** | Una factura pagada ya gastó cupo; con solo «para pago», lo pagado dejaba de contar |
| 2026-12-12 | Las ventanas de compra partida y de compra duplicada solo miran hacia atrás | El doc 03 dice «desde 15 días antes de su fecha hasta esta factura»; una factura fechada después no debe contar |
| 2026-12-12 | Rechazar siempre pide nota, también desde «En revisión» | Había dos formas de rechazar y una no la pedía |
| 2026-12-12 | El cuadre separa pagado, para pago, en revisión o retenido y rechazado; lo rechazado no suma a lo facturado | Lo pagado aparecía como retenido y lo rechazado seguía contando |
| 2026-12-12 | «Entregado con constancia» no cuenta una factura rechazada ni una repetida sin liberar | La entrega de una repetida ya está en la factura original: se contaba dos veces |
| 2026-12-12 | El motor rechaza montos, cantidades y precios que no sean enteros mayores que cero, fechas que no sean AAAA-MM-DD y parámetros que no sean enteros | Antes un monto negativo liberaba cupo y una fecha mal escrita apagaba una alerta en silencio |
| 2026-12-12 | La liberación con dos firmas queda a nombre de quien pone la segunda | Es quien la ejecuta; la nota guarda las dos firmas |
| 2026-12-12 | Pruebas con mutación (Stryker) sobre `lib/reglas` y `lib/croma`, mínimo 85 % | De 75 % a 98 %: una regla que se puede quitar sin que falle una prueba no está probada |
| 2026-12-13 | La portada muestra los logos del evento y, sin logo, las fuentes del Estado | Los logos del hackathon (tomados de su sitio y del de la universidad) dan contexto al jurado. Las fuentes van con su nombre para no sugerir que avalan la herramienta. El del PNUD va como texto: su sitio no dejó descargarlo |
| 2026-12-12 | Montserrat reemplaza a Archivo para el texto; Spline Sans Mono sigue para cifras y códigos | Se probó en todas las vistas: se ve más amable y se lee bien en tablas. Los titulares bajaron de tamaño porque es más ancha |
| 2026-12-12 | Letra más liviana: titulares en 650 y negrita del cuerpo en 600 | La letra negra y muy condensada se veía pesada en pantallas de trabajo |
| 2026-12-13 | La simulación es una sola vista: indicadores y el gráfico de presupuesto, asignado y facturado; sale la pantalla de carga marino | Lo pidió Alejandro tras revisar el rediseño: menos texto y más gráficos fáciles de explicar |
| 2026-12-13 | Los niveles del semáforo se muestran como «Riesgo alto», «Por revisar» y «Sin alertas», no como el color; los datos siguen con Rojo, Amarillo y Verde | Lo pidió Alejandro |
| 2026-12-13 | Asignaciones e inscripciones van dentro de proveedores en el menú y las migas; menú de hamburguesa en tableta y celular | Lo pidió Alejandro |
| 2026-12-13 | Contratista: la carga en un modal. Revisor: confirmar en un carrusel con forma de celular, y el historial en otra página | Lo pidió Alejandro |
| 2026-12-13 | Antes de entrar con un rol, `/activar`: un solo botón para activar la simulación, sin migas ni menú (excepción a «toda vista menos la portada lleva migas», a pedido); al final de la simulación, «Ir a la navegación por roles» | Lo pidió Alejandro |
| 2026-12-13 | El menú separa «Tableros» (control del gasto, presupuesto, tablero público) de «Trabajo» | Lo pidió Alejandro |
| 2026-12-13 | El expediente explica cada alerta con sus puntos de riesgo, qué se encontró y qué falta | Lo pidió Alejandro: no se entendía el «+40» |
| 2026-12-13 | Guía en pantalla completa con un dibujo de cada vista, que recorre las vistas del rol | Lo pidió Alejandro: el tour debía ser más visible |
| 2026-12-13 | El semáforo de la portada pasa a ser un semáforo visual (caja marina con tres focos y sus cifras), y la portada también tiene su guía; una guía que ya salió sigue visible hasta cerrarla aunque la vista se vuelva a pintar | Lo pidió Alejandro |
| 2026-12-13 | En la portada, el recorrido de un peso lleva el semáforo de las facturas a la izquierda y los seis pasos numerados (1 a 6) a la derecha; la cabecera de las tarjetas pasa a la banda tenue de las tablas | Lo pidió Alejandro |
| 2026-12-13 | Ajustes de la revisión del equipo: el fondo de «Datos de la demo» sale de los movimientos (COP 1.140 M), el paso 6 de la portada muestra lo listo para pago y lo pagado, y el nivel «Amarillo» del proveedor se muestra como «Ámbar». La portada usa la foto del paisaje del Eje Cafetero | Lo pidió Alejandro, con la revisión del equipo |
| 2026-12-13 | Las tarjetas con título llevan la cabecera en una banda gris separada del contenido; en la portada, la factura va a la izquierda del recorrido y el titular del caso dice «Control eficiente sobre los recursos»; el titular principal pasa a «Cada peso tiene un propósito» | Lo pidió Alejandro |
| 2026-12-13 | Reasignar entre rubros y el historial de repartos van en su propia página, como subsección de «Presupuesto» en el menú | Lo pidió Alejandro |
| 2026-12-13 | La coordinadora y control interno también registran proveedores desde el NIT, en la vista de inscripciones; pagos y el operador no | Lo pidió Alejandro: ahí se validan y se registran. Quien paga no da de alta al proveedor. Cambia docs/03 §7 |
| 2026-12-13 | La asignación dice con un enlace dónde comprobar lo que la bloqueó (presupuesto, mapa del Reporte 054, ficha del proveedor o aporte); el sello de estado va sin punto; la inscripción, con menos texto | Lo pidió Alejandro |
| 2026-12-13 | Portada: el recorrido de un peso en bento y los aliados con las fuentes oficiales al final | Lo pidió Alejandro, para distribuir mejor la información |
| 2026-12-13 | Pie de página común, franja tricolor de vuelta al borde superior del menú y sin la tira de puntos en el tablero público | Lo pidió Alejandro: la franja se había perdido en el rediseño y los puntos confundían |
| 2026-12-13 | Cada vista abre con una guía de dos frases (qué se ve y qué puede hacer el rol) que sale una sola vez por vista y por rol; reemplaza al recorrido de la pantalla de inicio | Lo pidió Alejandro, para que un revisor entienda cada pantalla sin explicación |
| 2026-12-13 | El selector de roles vive en el encabezado, como menú, y la simulación deja de llevar las tarjetas de rol | Lo pidió Alejandro: las tarjetas empujaban la gráfica hacia abajo |
| 2026-12-13 | Menú propio para cambiar de persona y una sola alerta de emergencia por pantalla | Revisión de Alejandro sobre `/mapa`: el desplegable del navegador desentonaba y la franja repetía el distintivo |
| 2026-12-13 | Para inscribirse, el proveedor ya debe estar registrado en el SECOP | Lo pidió Alejandro. Quien va a recibir dinero público debe existir primero en el sistema de compras públicas |
| 2026-12-13 | Inscripción de proveedores desde el NIT, en manos del contratista | El doc 03 §7 ya lo decía; faltaba la pantalla. Lo que una fuente no responde cuenta como alerta |
| 2026-12-13 | La emergencia abre el menú: simulación del sismo y mapa, con un distintivo que late | El reto habla del sismo del 10 de agosto: debe verse de primeras en qué emergencia se está |
| 2026-12-13 | Mapa de la emergencia, para todos los roles (antes estaba fuera del MVP) | Lo pidió Alejandro. Muestra la muestra simulada del Reporte 054 y el gasto por municipio |
| 2026-12-13 | La guía se abre sola, en pantalla completa, y explica solo su vista; sin recorrido entre vistas | Lo pidió el equipo: un aviso por vista, sin navegar dentro de la guía |
| 2026-12-13 | Solo llevan guía las vistas con operaciones a mano o difíciles de explicar | Lo pidió el equipo: los tableros, listas, historiales y el mapa se entienden solos |
| 2026-12-13 | El contratista se inscribe primero (NIT y correo, fuentes, vínculo) y solo después ve sus facturas | Sigue los wireframes del equipo; licitaciones y órdenes quedan fuera del MVP |
| 2026-12-13 | Selector de emergencias en el distintivo y mapa integrado en la simulación | La información va por emergencia; las otras emergencias son ejemplos sin datos |
| 2026-12-13 | Opciones de la demo en el botón «Demo» del encabezado, no al pie del menú lateral | Lo pidió el equipo |
| 2026-12-13 | El pago se registra en el expediente, con aviso visible; movimientos con registro lateral; repartos con todos los rubros | Lo pidió el equipo, para leer mejor las cifras al decidir |
| 2026-12-12 | Gobierno en tres papeles: entidad que usa, operador neutral que firma y código abierto | Nadie tiene todo el poder. Resiste los cambios de gobierno |
| 2026-12-11 | Nombre: Centinela (antes Lupa Previa) | Lo propuso Carlos. Se integraron su compra partida y su puntaje de 0 a 100 |
| 2026-12-11 | La constancia de recibido es el evento 032 de la DIAN | Es el evento oficial «recibo del bien o prestación del servicio» (Resolución DIAN 227 de 2025) |
| 2026-12-11 | Las repetidas se detectan también por CUFE | Es el identificador único de la factura electrónica |
| 2026-12-11 | Tamaño atípico al 100 % de los ingresos (antes 50 %) | Con 50 %, un proveedor con 34 contratos salía en amarillo por poco |
| 2026-12-11 | Las facturas retenidas o en revisión no gastan cupo | Si se rechazan, no deben bloquear el rubro |
| 2026-12-11 | Una asignación a un proveedor en rojo queda «En revisión» y reserva su cupo | El dinero alcanza, pero el proveedor necesita una persona antes de comprometerlo |
| 2026-12-11 | Si sale presupuesto, no se deshace nada: el rubro queda sobrecomprometido | Deshacer compromisos ya firmados no es realista |
| 2026-12-11 | Reto 03 Reconstrucción | El reto pide justo esto, y Croma tiene las fuentes |

## Pendientes

### Antes de programar (revisión final del 12 dic.)

Revisión general antes de crear el proyecto. Ya están verificados:

- los 25 parámetros de la hoja contra [03-logica-de-negocio.md](03-logica-de-negocio.md);
- las 35 facturas, las 19 asignaciones, los proveedores y el cuadre por rubro contra [07-casos-de-prueba.md](07-casos-de-prueba.md);
- las cifras del recorrido de la demo.

Todo coincide. Queda lo siguiente; entre paréntesis va la recomendación.

**Recomendaciones aplicadas el 12 dic.** en 02, 03, 05, 06, 07, 08, 10 y en la hoja; los puntos marcados [x] ya están en esos documentos. Siguen abiertos los nombres de los frentes y el permiso de la organización.

**Bloquea el arranque**

- [ ] **Nombres de los frentes A, B y C** en [10-plan-de-trabajo.md](10-plan-de-trabajo.md), sección 3.
- [ ] **Permiso de la organización** para subir al repositorio los documentos y la hoja preparados antes del evento.
- [x] **Qué va al repositorio público.**
  - Sí van:
    - la carpeta `centinela-docs/`;
    - `centinela_datos_demo.xlsx`, que no tiene NIT reales;
    - `hoja_centinela.py` y `cachear_valores.py`.
  - No van:
    - `centinela_datos_demo_con_nits_reales.xlsx`, `lupa_previa_datos_demo.xlsx`, `probar_lupa.py` y `probar_validacion.py`, que tienen NIT y nombres de empresas reales;
    - las versiones v1 a v3 de la hoja, que ya no se usan;
    - los JSON de SECOP descargados.

**Reglas que faltan por definir**

- [x] **Vía urgente.** La regla tiene su plazo de 48 horas, pero no su flujo ni un caso de prueba.
  - Lo que ya muestra el lienzo:
    - la activa control interno desde el expediente de una factura Retenida, con una justificación obligatoria que se publica;
    - la factura pasa a Para pago y sigue visible en rojo.
  - Falta decidir qué pasa si la revisión de las 48 horas la rechaza cuando ya se pagó. Recomendación: no se deshace el pago; queda «Pagada con observación», se abre un pendiente de recobro y entra en la exportación para la Contraloría.
  - Falta también una prueba en Vitest, aparte de la hoja.
- [x] **Quién decide una asignación «En revisión»** (proveedor en rojo). [03-logica-de-negocio.md](03-logica-de-negocio.md) dice quién no puede, pero no quién sí. (Control interno; nunca la coordinadora que asignó.)
- [x] **Asignación con ítem y cantidad.** La orden de compra del lienzo y el flujo de [02-producto.md](02-producto.md) llevan ítem, cantidad y precio unitario. La tabla `asignaciones` y la hoja no los llevan, y el revisor necesita la cantidad esperada.
  - Recomendación: agregarlos a `asignaciones` como campos opcionales; las reglas no cambian.
  - Al cargar la factura, el contratista elige su asignación, como en el lienzo.
  - En el MVP, cada factura tiene un solo ítem.
- [x] **Reglas marcadas [nueva] en [03-logica-de-negocio.md](03-logica-de-negocio.md):** sin datos financieros, datos compartidos, no existe en la DIAN y cuenta cambiada. Ninguna tiene puntos ni caso de prueba. (Para el MVP: «no existe en la DIAN» con 100 puntos y una prueba, porque sale en el paso 7 de la demo. Las otras tres se muestran como aviso sin puntos, o se dejan fuera.)
- [x] **Dónde entra la IA.** El reto pide que la IA extraiga los datos de las facturas, pero el XML ya trae los datos estructurados.
  - Recomendación: Claude sugiere el ítem de referencia (R01…) a partir de la descripción de la línea del XML y una persona lo confirma; también resume el expediente de cada alerta.
  - Nunca decide.
  - Preguntar a los mentores cómo se activan los créditos.
- [x] **Cifras del pitch.** D14 en [10-plan-de-trabajo.md](10-plan-de-trabajo.md) usa 1.871 contratos y $401.207 millones, que no tienen fuente en estos documentos. [01-contexto.md](01-contexto.md) y el guion usan 1.243 contratos, de 275.000 a 289.000 millones, con el 77 % del valor por urgencia manifiesta. El 84 % del reto se mide sobre el número de contratos y puede ir junto al 77 %, que se mide sobre el valor. (Usar el 84 % del reto y las cifras de 01; quitar 1.871 y 401.207.)
- [x] **Duración del video.** El evento admite hasta 2 minutos; el reto sugiere de 1 a 1,5. El guion de [08-demo-y-entrega.md](08-demo-y-entrega.md) dura 2 minutos. (Recortarlo a 90 segundos.)

**Arreglo pendiente en la hoja**

- [x] La fila «Plazo de la bandeja de revisión» de Parámetros dice «Si un revisor no decide…»; debe decir control interno.
  - Hay que corregir el texto en `hoja_centinela.py` y regenerar las dos hojas.
  - Ninguna cifra cambia.

**Menor, se puede decidir construyendo**

- [x] El ejemplo del flujo en [02-producto.md](02-producto.md) usa una inundación en el Chocó con COP 5.000 millones y carpas a COP 400.000. Pasarlo al sismo y a las cifras de la hoja.
- [x] F34 la compra la Fundación, pero entra en el cuadre del fondo, y el aporte M04 de la Fundación no tiene respaldo. Aclararlo en [07-casos-de-prueba.md](07-casos-de-prueba.md) o dejarlo así: es una compra registrada, no plata del fondo.
- [x] Vocabulario: el lienzo dice «orden de compra» donde estos documentos dicen «asignación». (En la aplicación, «asignación».)


### Del evento (preguntar a la organización)

- [ ] **¿Se puede subir esta carpeta de documentos al repositorio?** La regla dice que no se puede llegar con código hecho, solo la idea. Estos archivos son investigación y especificación, no código. Confírmenlo antes de subirlos. Si la respuesta es no, se usan como notas del equipo y se reescriben en el evento.
- [ ] ¿La hoja de cálculo cuenta como código previo? Si hay duda, se rehace en el evento como parte del trabajo.
- [ ] ¿Qué rubros y porcentajes usa el PNUD? ¿Hay una matriz de ejemplo?
- [ ] ¿El jurado traerá facturas o datos de prueba propios?
- [ ] ¿Hay créditos de Croma adicionales para los equipos?
- [ ] ¿Quién se queda con el proyecto si gana? Las bases dicen que la propiedad intelectual es del equipo: confirmen qué pasa después.

### Del motor (auditoría del 12 dic., sin resolver)

Hallazgos de la revisión del motor contra el doc 03 que cambian comportamiento y necesitan decisión del equipo antes de tocar el código:

- [x] **El semáforo del proveedor es retroactivo.** Resuelto el 13 de diciembre: se evalúa en cada asignación y en la fecha de cada factura (doc 03, §2). Se calcula una vez con lo comprometido al final y se aplica a todas sus asignaciones y facturas. Una asignación nueva que lo ponga en rojo por tamaño atípico cambia, hacia atrás, asignaciones ya aprobadas y facturas que ya iban para pago. El doc 03 dice «lo recalcula en cada asignación». Propuesta: evaluar con lo comprometido hasta cada asignación y guardar la decisión.
- [ ] **El estado inicial de una factura se recalcula con cada cambio** mientras nadie haya actuado sobre ella, y se congela en cuanto alguien actúa. Por eso una asignación nueva puede pasar sola una factura de «En revisión» a «Para pago», y una factura aprobada no vuelve a revisión si después llega una entrega parcial. Propuesta: guardar la evaluación al cargar y definir qué eventos reabren la revisión (la entrega, sí).
- [x] **La factura no está ligada a una asignación.** Resuelto el 13 de diciembre: la factura lleva su asignación, de ella salen rubro y municipio, y no se paga mientras la asignación esté En revisión (doc 03, §4). El doc 03 dice que el contratista elige la asignación y que el rubro y el municipio salen de ella; hoy se aceptan un rubro y un municipio cualesquiera.
- [x] **Los cambios de porcentaje no se validan.** Resuelto el 13 de diciembre: `revisarCambio` los valida y existe la revisión posterior (doc 03, §1). **Sigue pendiente** la doble firma para cambiar parámetros: la pantalla de parámetros no existe.
- [ ] **Avisos [nueva]** «Datos compartidos» y «Cuenta cambiada», y el paso a otra persona a las 48 horas: están en el doc 03 y no en el código. O se construyen, o se marcan fuera del MVP. «Sin datos financieros» ya sale en la verificación en vivo.
- [x] **Umbrales que seguían en el código** (13 de diciembre de 2026): «2 o más alertas → rojo» del proveedor y «2 o más facturas» de la compra partida ya salen de `parametros` (`alertas_rojo_proveedor` y `partida_min_facturas`, los dos en 2).
- [ ] El municipio se busca por nombre y no por código DIVIPOLA (hay homónimos).

### Del producto

- [ ] Acordar con el PNUD el umbral de tamaño atípico.
- [ ] Probar la Procuraduría con la cédula de un representante legal.
- [ ] Verificar si el RUES trae dirección, teléfono y cédula del representante (para «datos compartidos»).
- [ ] Ver si Colombia Compra publica los precios del instrumento de Atención a Emergencias de la Tienda Virtual del Estado, para usarlos como referencia. Desde el sismo hubo 27 órdenes de compra por COP 1.333 millones.
- [x] Confirmar la ruta exacta y el costo de la consulta de factura electrónica de la DIAN en el OpenAPI de Croma: `POST /co/dian/electronic-document/v1`, con `cufe` y `document_number`; puede responder 202 y quedar en cola.
- [ ] Poner `CROMA_API_KEY` en Vercel para que «Verificar un NIT real» funcione en producción. Sin ella, la pantalla lo dice y la demo sigue igual.
- [ ] Pasar la caché de Croma a la tabla `cache_croma` (hoy es en memoria, por instancia).
- [ ] Probar la DIAN en vivo con un CUFE que se pueda usar, y conectar la carga de la factura del contratista. Hasta entonces la respuesta de la DIAN es simulada y el doc 08 lo dice.
- [x] Configurar `ANTHROPIC_API_KEY` en Vercel para que la IA funcione en producción (13 de diciembre de 2026; probada con una sugerencia de ítem y un resumen).
- [ ] Precios de referencia desde el SECOP: buscar contratos con cantidad y valor por unidad (por ejemplo, órdenes de la Tienda Virtual) antes de reemplazar los de la hoja.
- [ ] Reportar a Croma lo de `added_value` en `secop/modifications-search`.

### Del tablero (frames 10 a 14 del Miro, 12 dic)

El plan técnico, la votación del stack y el prototipo que se subieron al Miro proponen cosas que estos documentos no tienen o que contradicen. Hay que cerrarlas antes de programar:

- [ ] **Stack.** La votación del frame 14 sigue abierta. El plan técnico (frame 13) propone dos bases obligatorias, Supabase para la operación y ClickHouse para las consultas, más un trabajador autónomo con webhooks y tareas programadas y las tablas `agent_jobs` y `human_inbox_actions`. Aquí vale lo decidido: Supabase, con ClickHouse opcional y sin ese trabajador. Si la votación lo cambia, se actualizan [05-arquitectura.md](05-arquitectura.md) y esta tabla.
- [ ] **Facturas en PDF.** El plan técnico lee facturas en PDF con Firecrawl. Contradice la decisión de arriba (solo XML o CUFE): avisar en el Miro. Firecrawl queda para los informes de Transparencia Reconstruye y del Fondo Milagro.
- [x] **Recibido en terreno.** Resuelto con el lienzo de Jean Pierre: el revisor confirma desde el celular la cantidad, el estado y una foto. El SMS del prototipo de Wally queda fuera.
- [x] **Facturas por correo.** Resuelto con el lienzo de Jean Pierre: el contratista carga el XML en el portal. El buzón del prototipo de Wally queda fuera del MVP.

### Ajustes al lienzo de Jean Pierre (manda la documentación)

Lo que hay que cambiar en el lienzo para que cuadre con estos documentos. Revisado el 12 de diciembre sobre el índice y seis pantallas (inicio, presupuesto, expediente rojo, reglas, empresa vinculada y verificar entrega).

- [ ] **Escenario y cifras.** El lienzo usa una inundación en La Mojana (Sucre) con 1.840 familias, $4.800 M y los rubros Agua, Salud, Vivienda, Alimentación y Aseo. La demo, las pruebas y el video usan el sismo del 10 de agosto con los 35 casos y las 19 asignaciones de la hoja (Salud con tope de 198 millones, Albergue de 275 millones).
- [ ] **Plazo de control interno.** La pantalla de reglas dice «1 firma · 4 h» para el ámbar; son 48 horas.
- [ ] **Rubro al 90 %.** El lienzo bloquea lo nuevo al 90 %. Según [03-logica-de-negocio.md](03-logica-de-negocio.md), al 90 % el rubro queda En alerta y sigue aceptando asignaciones que quepan; se bloquea al 100 %.
- [ ] **Cuadre.** El expediente exige «facturado ≤ asignado». Lo facturado sí puede pasar lo asignado (D6 de [10-plan-de-trabajo.md](10-plan-de-trabajo.md)): suma puntos, no bloquea.
- [ ] **Límite del proveedor.** Dice $750 M. Con las reglas, el máximo es 200 millones × 1,5 = 300 millones.
- [ ] **Lectura de PDF.** La pantalla de fuentes la muestra como «Híbrido». Las facturas entran solo por XML o CUFE.
- [ ] **NIT ficticios.** Usa NIT que empiezan por 900 (por ejemplo 900.123.456-7). Los ficticios empiezan por 999 para no coincidir con empresas reales.
- [ ] **Precio de referencia.** Compara contra el P75 de SECOP; debe decir «mediana de SECOP» (decidido el 12 de diciembre, ver [03-logica-de-negocio.md](03-logica-de-negocio.md)).
- [ ] **Firmas en rojo.** Dice «revisor de pagos 1 y 2». Según [03-logica-de-negocio.md](03-logica-de-negocio.md), firman control interno y pagos, nunca quien compró.
- [ ] **Nombres de rol.** «Revisor de pagos» pasa a «Control interno». El revisor en terreno se queda como está.
- [ ] **Estilo final.** El lienzo es un esquema en grises con la fuente del sistema. Al construir: las letras y la paleta del doc 06 (Montserrat y Spline Sans Mono), colores del semáforo de [06-diseno.md](06-diseno.md) y su palabra (Retenida, En revisión, Para pago) en vez de «■ Rojo · 50». Sin flechas ni símbolos decorativos.
- [ ] **Deshacer.** Los movimientos no se borran: «Deshacer» escribe un movimiento contrario.
- [ ] **Otros detalles del lienzo.**
  - El rol «Compras» de la orden de compra es la coordinadora.
  - En «Radicar factura» sobra la frase «también puedes enviarla por correo o WhatsApp».
  - La nota de Wally en «8i · Reglas y fuentes» (verde por debajo de 20, ámbar de 20 a 44, rojo desde 45) no aplica: mandan los cortes de C2.
- [ ] **Fuera del MVP, salvo que el equipo decida otra cosa.** Reparto y compras sugeridos por IA, licitaciones a las que se postula el proveedor, orden de compra que el proveedor acepta, factura bloqueada sin acta (en los docs entra y queda en revisión por «sin constancia»), modo sin conexión, reporte ciudadano de irregularidades y reserva mínima por rubro.

### De la tanda del 13 de diciembre (por confirmar con el equipo)

- [ ] **Firma del proveedor en el acta.** El lienzo pone tres firmas, una del «Proveedor · Representante en sitio». Una nota de Wally sobre esa pantalla dice que el proveedor no debe poder firmar el recibido. Se construyó así: el proveedor firma que **entregó**, quien recibe por la comunidad firma el **recibido**, y el contratista sigue sin poder confirmar su propia entrega. Falta que el equipo diga si eso responde a la nota o si la firma del proveedor se quita.
- [ ] **Reporte por WhatsApp.** La pantalla del revisor lo anuncia como hoja de ruta para cuando no hay señal. Arriba, este documento deja fuera el SMS del prototipo de Wally y pide quitar la frase «también puedes enviarla por correo o WhatsApp» de «Radicar factura». No se contradicen del todo (uno es la entrega, el otro la factura), pero el equipo debe decidir si el anuncio se queda.
- [ ] **Fotos en la entrega.** El lienzo pide mínimo dos fotos antes de firmar. La demo no tiene cámara: lo dice en pantalla y deja confirmar sin foto.
- [ ] **Acta parcial.** Si llega menos, hoy se pide observación y la factura pasa a revisión. El lienzo además pide motivo (faltan unidades, dañados, otro) y fotos de la novedad.
- [ ] **Migración de Supabase** `20261213000000_decisiones_presupuesto.sql`: aplicarla antes de conectar la base, o los eventos de movimientos y repartos no se guardan.
- [ ] **Inscripción: el servidor debe repetir la consulta.** En la demo, los datos con que se valida la empresa los arma el navegador. Antes de usarse de verdad, el servidor debe consultar RUES y SECOP por su cuenta al guardar.
- [ ] **Inscripción: DIAN, SIGEP y zona afectada.** Todavía no se consultan en línea. Una empresa real queda en amarillo y sin factor local hasta que alguien los verifique. Definir quién y cómo.
- [ ] **¿Basta el perfil de proveedor en el SECOP?** Hoy el requisito se cumple si el NIT tiene perfil en el SECOP. Confirmar con el equipo si además debe tener contratos o estar en SECOP II.
- [ ] **Mapa: epicentro y coordenadas.** El epicentro es ilustrativo y la muestra del Reporte 054 es simulada. Si se consigue el reporte real, reemplazar `lib/demo/geo.ts` y la pestaña de municipios.
- [ ] **Stryker** no se volvió a correr tras la tanda del 13 (el motor solo cambió en un tipo).
- [ ] **Factura repetida con dos firmas.** La F06 tiene el mismo número que la F05 y hoy, como cualquier roja, se libera con dos firmas: se podría pagar dos veces. Propuesta de la revisión del equipo: si coincide el número (o el CUFE), solo se puede rechazar. Es un cambio de regla en `docs/03` (§ decisiones sobre facturas rojas) con su prueba; no se hace sin acuerdo.
- [ ] **Quién revisa los cambios de porcentaje.** El doc 03 dice el operador; en la demo lo hace control interno porque no hay usuario del operador.

### Antes del pitch

- [ ] Confirmar con la UNGRD las cifras del sismo y su fecha de corte.
- [ ] No nombrar empresas reales en el video ni en el repositorio.
