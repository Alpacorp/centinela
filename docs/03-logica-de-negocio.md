# 03 · Lógica de negocio

Centinela aplica tres controles en orden: el proveedor, la asignación y la factura. Cada alerta explica de dónde sale y ninguna es una acusación: manda el caso a una persona, con la razón escrita.

Las reglas de este archivo son las de la hoja `centinela_datos_demo.xlsx`, probadas con 35 facturas y 19 asignaciones (ver [07-casos-de-prueba.md](07-casos-de-prueba.md)). Las reglas marcadas **[nueva]** no están en la hoja: se proponen para la aplicación y necesitan sus propios casos de prueba.

## Principios

1. **Primero el dinero, después el proveedor, después la factura.** Una asignación que no cabe en el tope se bloquea, sea quien sea el proveedor.
2. **Nada se borra.** Presupuesto, asignaciones y facturas son registros que solo se agregan. Corregir es agregar un movimiento nuevo.
3. **Cada decisión humana queda firmada.** Liberar una factura en rojo exige justificación y queda con nombre y fecha.
4. **Los parámetros son de la entidad.** Ningún umbral está escrito en el código: todos salen de la tabla de parámetros, y cambiarlos queda registrado.
5. **Señal, no sentencia.** El lenguaje dice «revisar», nunca «fraude» ni «corrupción».

## Parámetros

| Parámetro | Valor de demo | Qué hace |
|---|---|---|
| Fecha de la emergencia | 2026-08-10 | Base para medir la antigüedad del proveedor |
| Umbral de sobreprecio | 20 % | Sobreprecio si el precio unitario supera la referencia en más de este porcentaje |
| Días para «recién creado» | 180 | Recién creado si se matriculó menos de estos días antes de la emergencia, o después |
| Tamaño atípico | 100 % | Alerta si lo comprometido con el proveedor supera sus ingresos de un año. Se subió de 50 % a 100 % tras probar con proveedores reales. Acordarlo con el PNUD |
| Monto que exige aprobación | COP 20.000.000 | Valor de ejemplo de la entidad, no de la ley |
| Compra partida: ventana | 15 días | |
| Compra partida: «justo debajo» desde | 80 % | Desde el 80 % del monto de aprobación y por debajo del 100 % |
| Puntaje para rojo | 40 | Desde este puntaje la factura se retiene |
| Puntos: repetida | 50 | |
| Puntos: proveedor en rojo | 50 | |
| Puntos: compra partida | 40 | |
| Puntos: supera lo asignado | 30 | |
| Puntos: sin constancia de recibido | 25 | |
| Puntos: sobreprecio (base) | 20 | Más los puntos por cada punto porcentual sobre la referencia, hasta el máximo |
| Puntos: sobreprecio por punto porcentual | 0,5 | Medio punto por cada punto porcentual sobre la referencia. En la hoja va dentro de la fórmula, no como fila |
| Puntos: sobreprecio, máximo | 50 | Lo más que suma el sobreprecio. En la hoja va dentro de la fórmula, no como fila |
| Alerta de uso del tope | 90 % | Desde aquí el rubro queda En alerta y se avisa al coordinador con una reasignación propuesta |
| Límite base por proveedor | COP 200.000.000 | Valor de ejemplo. Máximo comprometido con un proveedor antes de los factores |
| Inscripción tardía | 30 días | Un proveedor inscrito más de estos días después de la emergencia es tardío |
| Factor por inscripción tardía | 25 % | Multiplica el límite del proveedor tardío |
| Factor local | 150 % | Multiplica el límite del proveedor de la zona afectada |
| Vía urgente | 48 horas | Lo vital se libera de inmediato y una persona lo revisa dentro de este plazo (ver la sección 6). Informativo en la hoja |
| Plazo de la bandeja de revisión | 48 horas | Si nadie decide, la alerta pasa a la siguiente persona de control interno. Informativo en la hoja |
| Compra duplicada entre actores: ventana | 30 días | |
| Puntos: actividad no corresponde | 30 | |
| Puntos: entrega parcial | 40 | |
| Puntos: compra duplicada entre actores | 30 | |
| Puntos: no existe en la DIAN **[nueva]** | 100 | No está en la hoja. Basta para retener la factura |
| Puntaje máximo | 100 | La suma de puntos de una factura se topa aquí. En la hoja va dentro de la fórmula, no como fila |

## 1. Presupuesto y rubros

- El **presupuesto vigente** en una fecha es la suma de los movimientos hasta esa fecha que tienen **respaldo verificado**: entradas positivas, salidas negativas.
- Cada movimiento dice qué **actor** lo hace. Los actores públicos registran su compromiso de forma obligatoria; los de cooperación y los privados, de forma voluntaria. Un aporte anunciado sin respaldo verificable (acto administrativo, certificado de la transferencia) queda registrado pero no suma hasta que se verifique.
- Cada rubro tiene un **porcentaje inicial**. El **porcentaje vigente** en una fecha es el inicial más los cambios de porcentaje hasta esa fecha. Los porcentajes vigentes siempre suman 100 %.
- Cada aporte es **libre** o tiene **destino**: un solo rubro, como la cooperación que llega «solo para agua». El **presupuesto libre** es la suma de los aportes libres verificados, menos las salidas.
- **Tope del rubro** = porcentaje vigente × presupuesto libre, redondeado al peso, + aportes con destino a ese rubro que ya llegaron. Cuando entra o sale plata, o cambia un porcentaje, todos los topes se recalculan. Un aporte con destino solo mueve el tope de su rubro.
- Cada salida dice de qué aporte se descuenta (por ejemplo, M03 sale de M01).
- **Comprometido** = asignaciones aprobadas + asignaciones en revisión (las que reservan cupo). Lo mismo vale para lo comprometido con un proveedor.

Los estados se revisan en este orden: primero Sobrecomprometido, luego Bloqueado, luego En alerta.

| Estado del rubro | Condición | Efecto |
|---|---|---|
| Abierto | Comprometido < 90 % del tope | Admite asignaciones mientras quepan |
| En alerta | Comprometido entre el 90 % y el 100 % del tope | Admite asignaciones mientras quepan. Avisa al coordinador con una reasignación propuesta |
| Bloqueado | Comprometido = tope | No admite asignaciones nuevas |
| Sobrecomprometido | Comprometido > tope, porque salió presupuesto o bajó el porcentaje | No se deshace nada. No admite asignaciones nuevas |

### Cambios de porcentaje

- Un cambio pasa puntos porcentuales de un rubro a otro, con fecha, justificación y quién lo aplicó. Nada se borra: para deshacerlo se escribe otro cambio en sentido contrario.
- **Aplica al instante con una firma** (quien coordina) para no frenar compras urgentes, y **una segunda persona lo revisa después** (por ejemplo, el PNUD como operador neutral).
- Un cambio no altera decisiones anteriores a su fecha: cada asignación se evalúa con el porcentaje vigente en su propia fecha.
- Ejemplo de la hoja: C01, el 26 de octubre, pasa 3 puntos de Reserva a Salud. Salud sube a 18 % (tope de 198 millones) y deja de estar sobrecomprometido.

Decidido el 12 de diciembre de 2026: los cambios de porcentaje entre rubros usan una firma para aplicar y una revisión después. Los cambios de parámetros siguen pidiendo dos firmas antes de aplicar.

Validación de un cambio (13 de diciembre de 2026, `revisarCambio`): los dos rubros existen y son distintos, los puntos son más que cero y el rubro que cede tiene esos puntos en la fecha del cambio (no queda en negativo). Como siempre pasan de un rubro a otro, la suma sigue en 100 %. La justificación es obligatoria. Si el rubro que cede queda por debajo de lo ya comprometido, el cambio se aplica y el rubro queda Sobrecomprometido: la pantalla lo avisa antes de confirmar.

En la demo no hay usuario del operador: la revisión posterior la hace control interno (o el operador, cuando exista), con una nota opcional. Quien aplicó el cambio no lo revisa.

### Registrar movimientos (13 de diciembre de 2026)

- La coordinadora registra las entradas (aportes) y las salidas (devoluciones o recortes). Nada se edita ni se borra.
- Una entrada dice quién aporta, el tipo de actor, el monto, el destino (uso libre o un rubro) y el soporte. Si se registra sin respaldo verificable queda «Sin respaldo» y no suma al fondo.
- **El respaldo lo verifica otra persona**: control interno o el operador, escribiendo el soporte que revisó (acto administrativo o certificado de la transferencia). Quien registró el aporte no lo verifica. El aporte cuenta para los topes **desde la fecha de la verificación**, no desde la del anuncio: las asignaciones anteriores no cambian.
- Una salida dice de qué aporte se descuenta. No puede pasar de lo que ese aporte todavía cuenta en el fondo (`disponibleParaRetirar`: lo que aportó menos las salidas ya registradas). Si pasa de lo que el aporte tiene **sin asignar**, se permite, y la pantalla avisa «Revisar»: los rubros pueden quedar sobrecomprometidos, y no se deshace nada.

Rubros de la demo:

| Rubro | Porcentaje |
|---|---|
| Agua y saneamiento | 15 % |
| Albergue | 25 % |
| Alimentación | 20 % |
| Salud | 15 % |
| Aseo y no alimentarios | 10 % |
| Transporte y logística | 10 % |
| Reserva | 5 % |

## 2. Validación del proveedor

Se hace una vez, al registrar al proveedor, y se puede refrescar. Los datos salen de Croma (ver [04-datos-y-croma.md](04-datos-y-croma.md)).

### Inscripción con el NIT (13 de diciembre de 2026)

La empresa se inscribe con su NIT y un correo; también la pueden registrar la coordinadora o control interno, desde la vista de inscripciones (13 de diciembre de 2026). No se suben papeles: Centinela consulta las fuentes y decide. Pagos y el operador solo consultan: quien paga no da de alta al proveedor.

- **Requisito: estar en el SECOP.** Solo se inscribe una empresa que ya tiene perfil de proveedor en el SECOP. Si no lo tiene, no se inscribe: primero se registra en el SECOP y vuelve con el mismo NIT. Si el SECOP no responde, el requisito no se da por cumplido y se pide volver a consultar.
- El NIT debe aparecer en el RUES (de ahí sale la razón social) y no puede estar inscrito ya.
- Cumplido el requisito, la empresa queda inscrita con el semáforo y el límite que dan las reglas de esta sección. Las alertas no impiden inscribirse: hacen que cada asignación pase por una persona, como con cualquier proveedor en amarillo o rojo.
- **Lo que una fuente no respondió cuenta como alerta**, nunca como «bien», y se anota como «sin dato». El RUT y los beneficiarios finales (DIAN) y la sede en la zona afectada aún no se consultan en línea: quedan pendientes, así que una empresa real no sale en verde ni recibe el factor local hasta que alguien los verifique.
- La fecha de inscripción es la del día. Quien se inscribe más de `tarde_dias` después de la emergencia recibe el límite reducido por `factor_tarde_bp`.
- La inscripción queda en la bitácora (objeto `proveedor`, acción `inscribir`), con el NIT y de dónde salieron los datos.

| Alerta | Regla | Fuente |
|---|---|---|
| Recién creado | Fecha de la emergencia − fecha de matrícula < 180 días. Incluye a las matriculadas después | RUES |
| Matrícula sin renovar | Último año renovado < año de la emergencia | RUES |
| Sin trayectoria | 0 contratos públicos previos | SECOP (perfil) |
| Sancionado | Tiene sanciones registradas | SECOP (sanciones) y Procuraduría |
| Conflicto de interés | El representante legal aparece como servidor público. Se muestra como «posible coincidencia, verificar»: la búsqueda en SIGEP es por nombre | SIGEP |
| Tamaño atípico | Si no hay nada comprometido con el proveedor, no aplica. Si los ingresos son 0, es alerta. Si no, es alerta cuando comprometido > ingresos × 100 % | RUES y Centinela |
| Sin RUT o beneficiarios finales | El RUT no está activo, o no hay beneficiarios finales registrados | Simulado en el prototipo (en la realidad, DIAN y su Registro Único de Beneficiarios Finales) |
| Sin datos financieros **[nueva]** | El RUES no trae ingresos del último año | RUES |
| Datos compartidos **[nueva]** | Dirección, teléfono, cuenta bancaria o representante legal iguales a los de otro proveedor | RUES y registro de Centinela |

En el MVP, las dos alertas **[nueva]** se muestran como aviso y no cuentan para el semáforo.

Semáforo del proveedor:

| Semáforo | Condición |
|---|---|
| Rojo | Sancionado, o conflicto de interés, o 2 o más alertas (`alertas_rojo_proveedor`) |
| Amarillo | 1 alerta |
| Verde | Ninguna alerta |

El tamaño atípico depende de lo comprometido, que crece con cada asignación: la aplicación lo recalcula en cada asignación. La hoja lo calcula con lo comprometido al final, y en los casos de prueba da lo mismo.

Cómo se recalcula (13 de diciembre de 2026, `semaforoAlAsignar`):

- **En cada asignación**, el semáforo usa lo que el proveedor ya tenía comprometido más esta asignación, si reserva cupo. Si esa asignación lo pone en rojo, ella queda En revisión. Las asignaciones anteriores conservan su decisión: el semáforo no cambia hacia atrás.
- **En cada factura**, el semáforo usa lo comprometido con el proveedor hasta la fecha de la factura. Una asignación posterior no vuelve «proveedor en rojo» a una factura anterior.
- La ficha del proveedor muestra el semáforo de hoy, con todo lo comprometido.

### Límite del proveedor

Cada proveedor tiene un monto máximo que se le puede comprometer en toda la emergencia:

```text
límite = límite base (200 millones)
       × 25 % si se inscribió en Centinela más de 30 días después de la emergencia
       × 150 % si es de la zona afectada
```

Así, quien llega tarde tiene un límite menor, como pide el reto, y la economía local no queda por fuera. Ejemplo: P11 se inscribió el 1 de octubre y no es local: su límite es 50 millones. P12 se inscribió el 5 de octubre pero es local: 75 millones.

Las empresas grandes sin contratos públicos no son sospechosas. SECOP solo muestra contratos con el Estado, y por eso «sin trayectoria» siempre se lee junto con los ingresos del RUES.

## 3. Asignación (compromiso con un proveedor)

Para cada solicitud de asignación (rubro, proveedor, monto, municipio, fecha y fuente):

La asignación puede llevar también ítem, cantidad y precio unitario, como la orden de compra del lienzo. Son opcionales y no cambian la decisión: le dicen al revisor en terreno qué cantidad espera y a la factura qué ítem cobra.

1. Se calcula el **tope del rubro** con el presupuesto y el porcentaje vigentes en esa fecha.
2. **¿Cabe en el tope?** Cabe si lo ya comprometido en el rubro, sumado al monto, es menor o igual al tope. Lo ya comprometido son las asignaciones anteriores que reservaron cupo.
3. **¿El municipio está en el Reporte 054?** La Corte avaló la emergencia solo para los municipios con afectación según el Reporte Situacional 054 de la UNGRD. En la hoja la lista es una muestra simulada.
4. **¿Cabe en el límite del proveedor?** Lo ya comprometido con ese proveedor, sumado al monto, debe ser menor o igual a su límite.
5. **¿La fuente sirve?** La fuente es el aporte (movimiento) que paga la asignación. Sirve si ya había llegado en la fecha de la solicitud, si es libre o tiene destino al mismo rubro, y si su saldo alcanza. El **saldo de un aporte** = lo que cuenta − las salidas que se descuentan de él hasta esa fecha − las asignaciones anteriores que reservaron cupo con él como fuente. La aplicación propone la fuente por orden de llegada: el aporte libre más antiguo con saldo. Quien asigna puede elegir otro; un aporte con destino solo se usa si se elige.
6. **Decisión:**

| Tope, Reporte 054, límite y fuente | Semáforo del proveedor | Decisión | Efecto |
|---|---|---|---|
| Alguno falla | Cualquiera | **Bloqueada** | No reserva cupo ni saldo de la fuente |
| Los cuatro pasan | Rojo | **En revisión** | Reserva el cupo y el saldo de la fuente mientras control interno revisa. Si la aprueba, queda Aprobada; si la rechaza, queda **Rechazada** y se liberan |
| Los cuatro pasan | Amarillo o verde | **Aprobada** | Reserva el cupo y el saldo de la fuente. El amarillo se muestra como aviso |

Así cada peso comprometido tiene un origen, y por cada aporte se puede listar qué asignaciones financió y cuánto le queda. Es lo que piden la cooperación y los privados para rendir cuentas de su plata.

El mensaje siempre dice el porqué, en este orden: «No cabe: el rubro ya tenía COP 240.000.000 de un tope de COP 250.000.000», «Fuera del Reporte 054: Leticia no tiene afectación reportada», «Supera el límite del proveedor: ya tenía COP 0 de un límite de COP 50.000.000», «La fuente M05 no sirve: solo financia Agua y saneamiento» o «Cabe: quedan COP 10.000.000 en el rubro. La paga M01».

## 4. Validación de la factura

Cada factura entra con: fecha, proveedor (NIT), número, rubro, ítem, cantidad, precio unitario, municipio de entrega, entidad que compra, CUFE, confirmación de recibido y cantidad recibida.

- El contratista elige la asignación que cobra, como en el lienzo. El rubro y el municipio salen de ella (13 de diciembre de 2026: lo que se mande en esos campos se ignora).
  - La asignación debe ser del mismo proveedor y haber comprometido plata: Aprobada o En revisión. Contra una Bloqueada o Rechazada no se factura.
  - El ítem debe ser del rubro de la asignación.
  - **Contra una asignación En revisión se puede facturar, pero no se paga** hasta que control interno la apruebe. Así el proveedor en rojo puede entregar y cobrar sin que salga un peso antes de la decisión.
  - Las facturas de la hoja no traen asignación: para ellas rige solo «supera lo asignado».
- En el MVP, cada factura lleva un solo ítem.
- El ítem de referencia (R01, R02…) sale del código del producto en el XML. Si no lo trae, Claude sugiere uno de la lista de precios de referencia a partir de la descripción, y una persona lo confirma antes de calcular el puntaje.

| Alerta | Regla |
|---|---|
| Repetida | Entre las facturas cargadas antes, en cualquier estado, hay una del mismo NIT con el mismo número, o del mismo NIT con el mismo valor y la misma fecha, o con el mismo CUFE. Se marca la segunda, nunca la original |
| Sobreprecio | Precio unitario > precio de referencia × (1 + 20 %). Exactamente 20 % no es alerta |
| Proveedor en rojo | El semáforo del proveedor es rojo |
| Supera lo asignado | Lo ya «para pago» de ese proveedor en ese rubro, más esta factura, supera lo comprometido con él en ese rubro (asignaciones aprobadas o en revisión). Las facturas retenidas o en revisión no cuentan: si se rechazan, no deben gastar cupo |
| Sin constancia | No hay recibido confirmado. En la aplicación, el recibido es el evento 032 de la DIAN o la confirmación de entrega en terreno. Desde el 13 de diciembre de 2026 esa confirmación es un acta con tres firmas (revisor, representante del proveedor y quien recibe): sin el nombre de las dos personas que firman en pantalla, la entrega no se registra |
| Compra partida | La factura vale desde el 80 % del monto de aprobación y menos que el monto (de 16 a menos de 20 millones). Además, desde 15 días antes de su fecha hasta esta factura hay 2 o más facturas así (`partida_min_facturas`) del mismo proveedor y rubro, contando esta y en cualquier estado, y juntas superan el monto |
| Actividad no corresponde | La actividad CIIU del proveedor no está en la lista del ítem facturado (Precios de referencia). Ejemplo: una constructora (4111) que vende mercados |
| Entrega parcial | Hay recibido, pero la cantidad recibida en terreno es menor que la facturada. Es la conciliación entre orden, entrega y factura |
| Compra duplicada entre actores | Entre las facturas cargadas antes, desde 30 días antes de su fecha, otra entidad ya compró el mismo ítem (mismo código) para el mismo municipio de entrega, en cualquier estado. Responde a «quién hace qué y dónde» |
| No existe en la DIAN **[nueva]** | El CUFE no aparece en la DIAN, o el emisor o el total no coinciden con lo cargado. Suma 100 puntos. En modo simulado, la DIAN responde «existe» para las 35 facturas de la semilla, así que sus resultados no cambian |
| Cuenta cambiada **[nueva]** | La cuenta de pago no es la registrada del proveedor, o cambió poco antes del pago. En el MVP es un aviso sin puntos |

## 5. Puntaje y semáforo de la factura

```text
puntaje = MIN(puntaje máximo,
    50 si repetida
  + 50 si proveedor en rojo
  + 40 si compra partida
  + 30 si supera lo asignado
  + 25 si sin constancia
  + 40 si entrega parcial
  + 30 si actividad no corresponde
  + 30 si compra duplicada entre actores
  + 100 si no existe en la DIAN            [nueva]
  + MIN(máximo, base + REDONDEO(porcentaje_sobreprecio × 100 × por punto)) si sobreprecio )
```

`porcentaje_sobreprecio` = precio unitario ÷ precio de referencia − 1. El **precio de referencia** es la mediana del precio unitario del mismo ítem en los contratos de SECOP II (no el percentil 75); cada precio guarda su fuente y cuántos contratos lo forman. En la demo son valores de ejemplo de la hoja «Precios de referencia». Con los valores de demo (puntaje máximo 100, base 20, 0,5 por punto, máximo 50) es `MIN(100, … + MIN(50, 20 + REDONDEO(porcentaje_sobreprecio × 50)))`. Ejemplo: 30 % por encima suma 20 + 15 = 35. 70 % por encima llega al máximo de 50.

En el código, calculen el porcentaje con aritmética exacta (enteros o decimales) y redondeen la mitad hacia arriba. Ojo con la coma flotante: en F25 (45 % por encima) da 42 en vez de 43. La hoja redondea el porcentaje a 6 decimales antes de multiplicar y da 43, como el cálculo exacto.

| Puntaje | Semáforo | Estado | Qué pasa |
|---|---|---|---|
| 0 | Verde | Para pago | Sale en la fecha de pago |
| 1 a 39 | Ámbar | En revisión | Una persona la revisa |
| 40 o más | Rojo | Retenida | No se paga hasta que alguien la libere con justificación, o se rechace |

Cada factura muestra la columna **«De dónde sale el puntaje»**, por ejemplo «sobreprecio de 45 % +43». Es lo que hace explicable al semáforo.

## 6. Estados y transiciones

```mermaid
stateDiagram-v2
    [*] --> Cargada
    Cargada --> ParaPago: puntaje 0
    Cargada --> EnRevision: puntaje 1 a 39
    Cargada --> Retenida: puntaje 40 o más
    EnRevision --> ParaPago: control interno aprueba con nota
    EnRevision --> Rechazada: control interno rechaza
    Retenida --> ParaPago: liberación con justificación y segunda firma
    Retenida --> Rechazada: rechazo
    EnRevision --> EnRevision: pide nota crédito o soporte
    Retenida --> ParaPago: vía urgente (control interno, justificación pública)
    ParaPago --> Pagada: se registra el pago
    Pagada --> PagadaConObservacion: la revisión de la vía urgente la rechaza
    PagadaConObservacion --> [*]
    Rechazada --> [*]
    Pagada --> [*]
```

- Una factura rechazada no consume cupo.
- Liberar una factura en rojo pide dos firmas: quien revisa y quien aprueba pagos. **Cada firma lleva su propia nota** (13 de diciembre de 2026): la segunda no puede quedar vacía ni repetir la de control interno, y el historial guarda las dos.
- **Pago de una entrega parcial** (13 de diciembre de 2026, `valorAGirar`). Si el revisor confirmó en terreno menos de lo facturado, se gira solo lo recibido × el precio unitario y la diferencia queda como **nota crédito pendiente**, escrita en el registro del pago. Si no llegó nada, no se gira: se pide la entrega o la nota crédito, o se rechaza. Sin constancia de recibido (por ejemplo, por la vía urgente) se gira lo facturado. Lo pagado del cuadre y del tablero cuenta lo girado. Ejemplo: F35 factura 300 kits a COP 95.000 y llegaron 210: se giran COP 19.950.000 y quedan COP 8.550.000 en nota crédito.
- Quien carga una factura no puede aprobarla.

### Vía urgente

Es para lo vital que no puede esperar la revisión de una factura Retenida, como agua o medicamentos.

1. Control interno la activa desde el expediente, con una justificación obligatoria que se publica.
2. La factura pasa a Para pago con la marca «Vía urgente». Sigue visible en rojo y con sus alertas: la urgencia no borra la alerta.
3. Otra persona de control interno, distinta de quien la activó, la revisa dentro de las 48 horas del parámetro.
4. Si la confirma, la marca queda como «Vía urgente confirmada».
5. Si la rechaza y la factura ya se pagó, el pago no se deshace (nada se borra). La factura queda «Pagada con observación», se abre un pendiente de recobro y entra en la exportación de alertas para la Contraloría. Si aún no se pagó, vuelve a Retenida.
6. Si nadie la revisa en 48 horas, pasa a la siguiente persona de control interno, como la bandeja.

## 7. Separación de funciones

| Acción | Quién | Quién no puede |
|---|---|---|
| Cambiar parámetros | Coordinadora, con segunda firma del operador (por ejemplo, el PNUD) | Nadie lo hace solo |
| Cambiar porcentajes entre rubros | Coordinadora, con justificación; aplica al instante y control interno o el operador lo revisa después. El cambio por revisar aparece en la bandeja de control interno | Quien lo aplicó no lo revisa |
| Registrar una entrada o una salida del fondo | Coordinadora | |
| Verificar el respaldo de un aporte | Control interno o el operador, con el soporte. El aporte sin respaldo aparece en la bandeja de control interno | Quien registró el aporte |
| Inscribir un proveedor | Contratista (su empresa), coordinadora o control interno, con el NIT. Centinela lo valida en las fuentes oficiales | Pagos y el operador |
| Asignar | Coordinadora | Quien la aprueba en revisión |
| Decidir una asignación En revisión | Control interno | La coordinadora que asignó |
| Cargar la factura | Contratista (XML o CUFE) | |
| Confirmar entrega | Revisor (en terreno), con un acta de tres firmas: la suya, la del representante del proveedor que entrega y la de quien recibe por la comunidad | El contratista y quien asignó. El proveedor firma que entregó; no firma el recibido |
| Revisar alertas | Control interno | Quien cargó la factura |
| Activar la vía urgente | Control interno, con justificación pública | Quien cargó la factura |
| Revisar la vía urgente | Otra persona de control interno | Quien la activó |
| Aprobar pagos | Ordenador del gasto (rol Pagos) | Quien la cargó |
