# 10 · Plan de trabajo consolidado

Este plan junta todo lo que el equipo dejó en el tablero de Miro con los documentos de esta carpeta y el reto oficial ([00-reto-oficial.md](00-reto-oficial.md)):

- las secciones 1 a 8;
- el marco «Criterio humano»;
- el «Plan de Wally» (producto, reglas y validación);
- el «Plan Maestro» (modelo contable, motor de riesgo, respuestas a las objeciones de Jean Pierre y arquitectura).

El orden es este: primero se resuelven los choques, después se congelan las decisiones y por último se construye por bloques, con cortes donde se recorta lo que no alcance.

## 1. Choques entre los aportes (resolver en el arranque)

Varios aportes dicen cosas distintas sobre lo mismo. Hay que elegir una sola versión antes de escribir código, porque los casos de prueba dependen de los umbrales.

| # | Tema | Plan Maestro (Miro) | Documentos y plan de Wally | Propuesta |
|---|---|---|---|---|
| C1 | Stack | Motor en FastAPI con Python; ClickHouse como base principal, con 7 tablas | Next.js con TypeScript en Vercel; Supabase (Postgres) para el estado; pruebas en Vitest ([05-arquitectura.md](05-arquitectura.md)) | Un solo proyecto en TypeScript, para no mantener dos lenguajes en 24 horas. ClickHouse queda para precios de SECOP, duplicados y cuadre, que es donde luce como patrocinador. **Decidido el 12 dic.** en [09-decisiones-y-pendientes.md](09-decisiones-y-pendientes.md): Next.js, Supabase y Resend, con ClickHouse opcional. La votación del Miro (frame 14) sigue con 0 votos; sus opciones recomendadas coinciden |
| C2 | Cortes del semáforo | Verde de 0 a 30, ámbar de 31 a 69, rojo de 70 a 100 | Verde 0, ámbar de 1 a 39, rojo desde 40 ([03-logica-de-negocio.md](03-logica-de-negocio.md)) | Mantener el de los documentos, porque los 35 casos ya tienen su resultado esperado calculado con esos cortes. Si se cambia, hay que recalcular la hoja. **Decidido el 12 dic.** |
| C3 | Umbral de sobrecosto | Más de 25 % suma puntos; más de 60 %, rojo | 20 % (documentos); 20 % y 40 % (Wally) | 20 % como en los documentos. **Decidido el 12 dic.** |
| C4 | Proveedor recién creado | Menos de 90 días | Menos de 180 días antes de la emergencia | 180 días, porque así están calculados los casos. **Decidido el 12 dic.** |
| C5 | Cifra del pitch | Lote de 2.000 facturas (brief 2) | 35 casos, no 2.000, y solo cifras con fuente (Wally) | Hablar de los 35 casos. El lote de 2.000 solo se nombra si se construye, y como sintético. **Decidido el 12 dic.** |
| C6 | Guion de la demo | NIT creado días antes del sismo; albergue en 240 de 250 millones; colchoneta a $144.500 frente a $85.000 de SECOP | Proveedor matriculado 13 días antes del sismo ([08-demo-y-entrega.md](08-demo-y-entrega.md)) | Un solo guion, con valores que existan en la hoja de casos. Verificado el 12 dic. contra la hoja: P03 matriculado 13 días antes del sismo, albergue en 240 de 250 millones. **Decidido el 12 dic.** |
| C7 | Firmas | Ámbar: una firma. Rojo: dos firmas o vía urgente de 48 horas. Bandeja con plazo de 48 horas y relevo | Rojo: dos firmas. Los cambios de parámetros piden dos firmas | Se suman sin chocar. Para la reasignación de porcentajes, que el reto pide ágil: una firma aplica el cambio al instante y la segunda lo revisa después. **Decidido el 12 dic.** |
| C8 | Recibido en terreno | Aplicación móvil que funciona sin conexión | La aplicación sin conexión queda fuera del MVP | Página web desde el celular, sin modo sin conexión. **Decidido el 12 dic.** |

## 2. Decisiones congeladas

Cambiar una decisión requiere decirlo al equipo y anotarlo en [09-decisiones-y-pendientes.md](09-decisiones-y-pendientes.md).

| # | Tema | Decisión | De dónde sale |
|---|---|---|---|
| D1 | Proyecto | Centinela: filtro antes del pago. El radar territorial entra como pestaña solo si sobra tiempo («Super-MVP») | Miro 2 y 3 |
| D2 | Enfoque | Del sistema a la persona: Centinela trabaja solo y avisa cuando necesita a alguien. La pantalla principal es una bandeja de notificaciones, no formularios | Miro 8, criterio humano |
| D3 | Quién decide | El sistema propone; retener o rechazar siempre lo decide una persona, con justificación. Lo verde pasa sin revisión | Miro 8, Res. 0075 |
| D4 | Fuentes simuladas | DIAN, RUES, Procuraduría y SIGEP simulados por defecto, como pide el reto. Croma en vivo solo como demostración, detrás del mismo adaptador | Reto, Miro |
| D5 | SECOP | Datos reales: precios de referencia de SECOP II | Miro, brief 2 |
| D6 | Cupo dinámico | Cupo del rubro = porcentaje × total vigente, recalculado en cada evento. Invariante: 0 ≤ pagado ≤ para pago. Lo facturado sí puede pasar lo asignado (en albergue se facturaron 301,8 millones contra 275 comprometidos): esa diferencia levanta «supera lo asignado» y no se paga sin revisión. Estados del rubro: Abierto, En alerta (desde el 90 %), Bloqueado (al tope) y Sobrecomprometido. Sobrecomprometido bloquea lo nuevo, no se anula lo comprometido y se propone una reasignación | Reto, Plan Maestro, doc 03 |
| D7 | Límite del proveedor | Base × factor de inscripción (quien llega tarde tiene menos) × factor local (los de la zona afectada tienen más) | Reto, Miro |
| D8 | Puntaje | De 0 a 100, por reglas explicables: sobrecosto frente a SECOP, CUFE duplicado, sin recibido, facturado mayor que asignado, proveedor atípico o con CIIU que no corresponde, compra partida, compra duplicada entre actores (3W/4W) y entrega parcial. El gasto fuera del Reporte 054 no suma puntos: bloquea la asignación (D9). Cortes y pesos según C2 a C4 | Brief 2, Plan Maestro, doc 03 |
| D9 | Ámbito territorial | Se alerta el gasto fuera de los municipios con afectación del Reporte Situacional 054 de la UNGRD, como ordenó la Corte | Miro 7 |
| D10 | Entrada de facturas | El contratista elige su asignación y carga el XML (o escribe el CUFE) en el portal; también hay carga masiva para la semilla. Se leen NIT, número, CUFE, ítem, cantidad y valores. PDF, correo y WhatsApp quedan fuera del MVP. **Decidido el 12 dic.** | Miro 8, reto |
| D11 | Dónde se ubica | En el Fondo Milagro: entre la autorización del gerente y la revisión de Fiducoldex. No cambia el flujo; lo hace verificable antes del giro | Miro 7 |
| D12 | Bitácora | Cada cambio de topes, asignación y decisión queda en un registro encadenado con SHA-256: quién, por qué, antes y después | Reto, Plan Maestro |
| D13 | Stack | Según C1. Claude para extraer facturas; Firecrawl para los informes de Transparencia Reconstruye y del Fondo Milagro. MotherDuck y TypeSafe AI fuera del MVP, salvo que el mentor diga otra cosa | Doc 05, Miro 4 |
| D14 | Cifras del pitch | Solo con fuente: el 84 % de los contratos del sismo fueron directos y hay $58,29 billones en necesidades (reto oficial); 1.243 contratos visibles por COP 275.000 a 289.000 millones, con el 77 % del valor por urgencia manifiesta (consulta propia, [01-contexto.md](01-contexto.md)). El 84 % cuenta contratos y el 77 % mide valor. La cifra de 1.871 contratos por $401.207 millones del Miro no se usa: no tiene fuente verificada | Reto, Miro 1 y 7, Wally |
| D15 | Datos de demo | Los 35 casos de la hoja son las pruebas y la base del guion | Doc 07, Wally |
| D16 | Recibido en terreno | Quien compra o asigna nunca firma el recibido. Prueba: foto con hora, GPS dentro del municipio y cantidad entregada. Si llega menos de lo facturado, se retiene o se ajusta antes del giro. En montos altos confirman dos personas: el delegado y un líder comunitario o de la JAC | Plan Maestro, objeción 3 de Jean Pierre |
| D17 | Más allá del tope | El tope solo controla cuánto se asigna. Centinela revisa cuatro momentos: tope y pertinencia, quién vende, cuánto cobra y qué llegó. Nada se paga sin asignación, factura validada y recibido | Plan Maestro, objeción 2 de Jean Pierre |
| D18 | Cuello de botella humano | Lo verde pasa solo. El proveedor se valida una vez, al inscribirse. Ámbar pide una firma y rojo dos. La vía urgente libera lo vital y se revisa en 48 horas. Bandeja con plazo de 48 horas, relevo a un grupo de control interno y aprobación en lote | Criterio humano, Plan Maestro, objeción 1 |

## 3. Roles

Los dos planes del tablero proponen los mismos frentes. Wally ya tomó el de producto, reglas y validación. Pongan los otros nombres antes de empezar.

| Frente | Responsable | Qué entrega |
|---|---|---|
| A. Datos y backend | _(nombre)_ | Modelo de datos, motor de reglas con pruebas, cupo dinámico, bitácora y API |
| B. IA e integraciones | _(nombre)_ | Adaptador de fuentes (simulado y Croma), precios de SECOP, extracción de facturas con Claude y ClickHouse |
| C. Interfaz y pitch | _(nombre)_ | Bandeja, pantallas por rol, cuadre, tablero público, recorrido guiado, video y publicación |
| D. Producto, reglas y validación | Wally | Umbrales, casos de prueba, preguntas a mentores, guion, revisión de textos y del video |

Wally está el sábado hasta las 3:30 p. m., vuelve en la noche y el domingo temprano. Su regla: si una decisión de producto no puede esperar a la noche, la toma quien esté construyendo y la anota en el marco de Wally.

## 4. Bloques de trabajo

H0 es la hora de arranque del equipo. La entrega cierra el domingo 13 de diciembre a la 1:00 p. m.; la premiación es a las 3:00 p. m.

### Bloque 0 · Arranque (H0 a H1)

- [x] Resolver los choques C1 a C8 y congelar las decisiones (cerrados el 12 dic.).
- [ ] Cerrar la lista «Antes de programar» de [09-decisiones-y-pendientes.md](09-decisiones-y-pendientes.md).
- [ ] Poner nombres en los roles.
- [ ] Repositorio público con esta carpeta (si la organización lo permite), proyecto desplegado vacío y variables de entorno.
- [ ] Regla: no se hace merge sin pruebas en verde.

### Bloque 1 · Núcleo (H1 a H5)

- [ ] **A:** tablas de usuarios con su rol, movimientos (cada aporte con su actor, su destino y su saldo), rubros, cambios de porcentaje, parámetros, proveedores, municipios, asignaciones (con su fuente), facturas y recibidos, precios de referencia, y decisiones con bitácora.
- [ ] **A:** motor de reglas como funciones puras: cupo dinámico, decisión de asignación, alertas de factura y puntaje. Las 35 facturas y 19 asignaciones de [07-casos-de-prueba.md](07-casos-de-prueba.md) en verde.
- [ ] **B:** adaptador de fuentes con modo simulado y modo Croma.
- [ ] **B:** precios de referencia desde SECOP II (mediana del precio unitario) para los ítems de la demo.
- [ ] **C:** estructura de pantallas, estilo de [06-diseno.md](06-diseno.md) y entrada con selector de rol.
- [ ] **D, antes de las 3:30 p. m.:** tareas 1 a 7 de su plan: roles, revisar los 35 casos, cerrar umbrales y pesos, unificar cifras, preguntar a los mentores, guion v1 de 90 segundos y nota de relevo.

**Corte H5:** sin el motor de reglas en verde no se avanza. Si va atrasado, B ayuda a A.

### Bloque 2 · Del aporte a la asignación (H5 a H10)

- [ ] **A:** registrar actores y aportes; el total y los cupos se recalculan en cada evento.
- [ ] **A:** límite del proveedor (D7) y regla territorial (D9).
- [ ] **B:** validación del proveedor: existencia, RUT, beneficiarios finales, sanciones, CIIU acorde con lo que vende y fecha de matrícula.
- [ ] **C:** pantallas de rubros (tabla con barra de uso) y de asignación.
- [ ] **C:** aviso al coordinador al 90 % del rubro, con la reasignación propuesta.

**Corte H10:** debe funcionar de punta a punta «entra plata, sube el cupo, la asignación cabe; sale plata, el rubro queda sobrecomprometido». Si no, se recorta la regla territorial.

### Bloque 3 · Factura, recibido y alertas (H10 a H15)

- [ ] **B:** carga de la factura en el portal del contratista (XML o CUFE) y carga masiva. Se leen NIT, CUFE, ítem, cantidad y montos del XML. Sin PDF ni correo.
- [ ] **B:** verificación simulada en la DIAN por CUFE.
- [ ] **A:** puntaje y semáforo de cada factura; lo verde pasa solo a «Para pago».
- [ ] **C:** bandeja de control interno: solo ámbar y rojo, con evidencia, decisión sugerida y dos botones (aprobar o retener, con justificación).
- [ ] **C:** recibido en terreno desde el celular, según D16.

**Corte H15:** funciona el momento clave: llega una factura con sobrecosto, queda retenida y control interno decide. Si no, se recorta la extracción con IA y se carga la factura con los datos ya escritos.

### Bloque 4 · Cuadre, bitácora y tablero (H15 a H19)

- [ ] **A:** bitácora encadenada y su vista.
- [ ] **C:** tablero de cuadre por rubro, ejecutado frente a comprometido, al instante.
- [ ] **C:** las dos métricas oficiales en pantalla: porcentaje del gasto trazable (meta 100 %) y tiempo de cuadre (inmediato).
- [ ] **C:** tablero público y exportación de alertas para la Contraloría.
- [ ] **B, si sobra tiempo:** pestaña de radar territorial por municipio.

### Bloque 5 · Pulido y pruebas (H19 a H22)

- [ ] Botón «Reiniciar la demo» y recorrido guiado por rol.
- [ ] **D, sábado en la noche:** tareas 8 a 12 de su plan: probar la demo con los 35 casos y el cupo dinámico, revisar los textos («revisar», nunca «fraude» ni «ilegal»), revisar el tablero y ajustar el guion a lo construido.
- [ ] Prueba de punta a punta en una ventana privada, como si fuera el jurado.
- [ ] Congelar funciones a las H22: después solo se corrigen errores.

### Bloque 6 · Entrega (H22 a H24, domingo temprano)

- [ ] Video de 1 a 1,5 minutos con el ciclo completo: proveedor, rubro, asignación, factura, recibido y alerta.
- [ ] **D:** grabar su parte o dejar el guion final, revisar el video contra la lista y dejar lista la publicación de LinkedIn o X.
- [ ] Repositorio público limpio: sin llaves, sin cédulas y sin la pestaña de NIT reales.
- [ ] Texto «Cómo probarlo en 2 minutos» junto al link.
- [ ] Definir quién sube la entrega antes de la 1:00 p. m. y quién va a la premiación a las 3:00 p. m.

## 5. Lo que no se puede quedar atrás

Cada fila es un requisito del reto. Al final, todas deben estar marcadas.

| Requisito del reto | Dónde se cumple | Listo |
|---|---|---|
| Inscripción y validación de un proveedor | Bloque 2 | [ ] |
| Rubros con topes | Bloques 1 y 2 | [ ] |
| Asignaciones que respetan el cupo dinámico | Bloques 1 y 2 | [ ] |
| Qué pasa con un rubro por encima del tope | Bloque 2 (sobrecomprometido) | [ ] |
| Carga de factura con su recibido | Bloque 3 | [ ] |
| Alertas: sobrecosto, duplicada y proveedor atípico | Bloque 3 | [ ] |
| Tablero con el cuadre por rubro | Bloque 4 | [ ] |
| Actores registrados: público obligatorio, privado voluntario | Bloque 2 | [ ] |
| Cada cambio de topes registrado y auditable | Bloque 4 (bitácora) | [ ] |
| DIAN y RUES simulados | Bloque 1 (adaptador) | [ ] |
| La IA extrae datos de las facturas | Bloque 3 | [ ] |
| Comparación de precios con SECOP | Bloques 1 y 3 | [ ] |
| No frena compras urgentes | D18: vía urgente; lo verde pasa solo | [ ] |
| Inscripción de proveedores abierta toda la emergencia | Bloque 2 | [ ] |
| Datos personales según la Ley 1581 | Solo empresas; sin cédulas en público | [ ] |
| Video, publicación en LinkedIn o X y link | Bloque 6 | [ ] |

## 6. Preguntas abiertas y responsable

| Pregunta | Quién | Antes de |
|---|---|---|
| ¿Se pueden subir los documentos y la hoja preparados antes del evento? | Organización | Bloque 0 |
| ¿Qué ofrece Croma en vivo (RUES, DIAN, sanciones)? | Wally, con los mentores | Bloque 1 |
| ¿TypeSafe AI aporta algo o se deja fuera? | Wally, con los mentores | Bloque 1 |
| ~~¿El video dura de 1 a 1,5 minutos o de 2 a 3?~~ Resuelto el 12 dic.: el evento admite hasta 2 minutos y el reto sugiere de 1 a 1,5; el guion dura 90 segundos | — | — |
| ¿Hay que estar en la premiación? ¿Cómo se activan los créditos de Claude? | Wally, con los mentores | Bloque 1 |
| ¿El control previo entra por el manual operativo del Fondo Milagro o por el contrato de fiducia? | Wally | Pitch |
| Leer en la fuente oficial la sentencia de la Corte y los decretos legislativos de septiembre antes de citarlos | Wally | Pitch |
| ¿Quién es el beneficiario final de cada pago: el proveedor o la familia? | Todo el equipo | Bloque 2 |

## 7. Frases para el pitch

- «Centinela no cambia el flujo del Fondo Milagro: lo hace verificable antes del giro.»
- «Centinela trabaja solo y solo te llama cuando te necesita.»
- «Centinela no agrega firmas: quita las que sobran y deja a las personas solo donde hace falta su criterio.»
- «Centinela llega antes que la Contraloría: frena el pago en vez de investigarlo un año después.»
