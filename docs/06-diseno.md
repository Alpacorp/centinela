# 06 · Diseño

Centinela controla dinero público y se ve como una plataforma institucional: encabezado fijo, menú lateral y tarjetas blancas sobre fondo gris claro, con los colores de la bandera como señales. Conserva del libro contable las cifras alineadas, la cifra protagonista y la cuenta del fondo. El color se reserva para lo que significa algo: el semáforo y las acciones.

## Por qué importa

Una interfaz se ve «hecha con IA» cuando todo queda con los valores por defecto. El jurado verá 9 equipos con la misma idea, así que verse distinto y serio suma en Ejecución. Las señales que hay que evitar:

- tonos morados, degradados y fondos con brillos;
- la fuente Inter en todo;
- tarjetas muy redondeadas con sombras grandes y efecto de vidrio;
- íconos de adorno que no nombran nada, emojis en los títulos y textos como «¡Bienvenido! 🚀»;
- animaciones de aparición en cada elemento;
- tablas que parecen pegadas de una hoja de cálculo, o partidas en mosaicos de tarjetas, y mucho espacio vacío.

## Valores

| Decisión | Valor |
|---|---|
| Fondo | Gris claro `#F3F5F8`; el contenido va en tarjetas blancas `#FFFFFF`. Encabezado y titular en banda marino `#0A2240`; banda gris `#F7F8FA` en los encabezados de tabla |
| Texto | Tinta `#0B0D10`. Secundario `#4A5261` |
| Líneas | `#DDE2EA`, de 1 px, y `#E9ECF1` entre filas |
| Acento | Azul institucional `#0B55B8` (`#083C82` al pasar el cursor y en texto sobre el tinte `#E8F1FC`), solo para acciones, enlaces y la sección activa del menú. Sin tonos morados |
| Señal | Amarillo `#FFD100`, solo sobre marino: la frase del titular. No es un estado. Bajo el encabezado va un filo tricolor (amarillo, azul `#003893` y rojo `#CE1126`, en proporción 2:1:1) |
| Rojo | Texto `#C8102E` sobre `#FFE1E4` |
| Ámbar | Texto `#8A5000` sobre `#FFE7A3` |
| Verde | Texto `#086B35` sobre `#D5F2DF` |
| Tipografía | Montserrat para todo el texto: seminegra (peso 650) en titulares y en la cifra protagonista, con el espaciado algo cerrado, y normal en el cuerpo. No tiene versión condensada: los titulares se ajustan por tamaño. La negrita del cuerpo es seminegra (600), nunca negra: una pantalla de trabajo llena de letra pesada cansa. Spline Sans Mono para cifras, NIT, CUFE y códigos, con números tabulares y cero sin barra |
| Formas | Esquinas de 8 px en tarjetas y tablas, 6 px en controles; píldoras redondas para estados y conteos. Una sombra leve (`0 1px 2px`) en tarjetas y tablas. Sin degradados ni vidrio |
| Íconos | De línea, dibujados en el proyecto, solo donde nombran algo: el menú, el buscador, el orden de una columna y la flecha de una acción. Sin emojis |
| Marca | Escudo amarillo con una «C» marino que hace de ojo vigía y un punto rojo, más la palabra CENTINELA en Montserrat negrita, en mayúsculas espaciadas. Es original: no copia el escudo nacional ni el de ninguna entidad. El mismo escudo es el favicon |
| Espaciado | Múltiplos de 4 px. Filas de tabla de unos 46 px: holgadas, sin desperdiciar pantalla |
| Cifras | Pesos con punto de miles (COP 1.250.000), alineadas a la derecha |
| Movimiento | Solo para cambios de estado, en 150 ms o menos. Se respeta el movimiento reducido. Única excepción: el indicador de carga de la simulación, que gira mientras corre |
| Textos | En español, con datos reales de la demo y verbos claros: «Asignar», «Retener factura», «Liberar con justificación». Nada de relleno |

**El color nunca va solo.** Cada estado lleva su palabra:

| Objeto | Rojo | Ámbar | Verde |
|---|---|---|---|
| Proveedor | Rojo · revisar antes de comprometer | Amarillo · aviso | Verde |
| Asignación | Bloqueada | En revisión | Aprobada |
| Factura | Retenida | En revisión | Para pago |
| Rubro | Bloqueado o Sobrecomprometido | En alerta | Abierto |

## Pantallas

Los roles y el flujo de las pantallas siguen el lienzo de Jean Pierre, [«Centinela · Presupuesto y alertas»](https://claude.ai/artifact/HRnveUVkPXDuXX1eEJWA2r): 68 pantallas para gobierno, proveedor, revisor en terreno y público. El prototipo inicial de Wally ya no se usa. El estilo, las palabras del semáforo, las reglas y las cifras son los de este documento, de [03-logica-de-negocio.md](03-logica-de-negocio.md) y de la hoja: el prototipo se ajusta a ellos, no al revés. Decidido el 12 de diciembre de 2026. En la aplicación se dice «asignación» donde el lienzo dice «orden de compra».

### Portada de la demo

- Arriba, a la izquierda: qué es Centinela en una frase («Cada peso del fondo, revisado antes de pagarse»), los botones «Ver la emergencia en 20 segundos» y «Entrar con un rol», y tres cifras vivas (fondo disponible, retenido antes de pagarse y facturas revisadas).
- A la derecha, el caso del día como titular: la factura repetida que el motor retuvo («COP 34.000.000 que no se pagaron dos veces»), con los dos renglones del libro y un enlace que abre su expediente como control interno. Si ya no hay una repetida retenida, el titular es el total retenido.
- Botón «Simular la emergencia»: abre la simulación (ver abajo), que termina en la elección de rol.
- Segunda sección, «Hecho para el reto 03, Reconstrucción»: dos filas en una tarjeta. Arriba, el evento, con los logos oficiales de GovTech Summit (por Colombiatech), ClickHouse, Croma y la Universidad del Rosario, y PNUD · SIGOB con su nombre; cada uno con su papel (evento, entidad del reto, sponsor del reto, datos del Estado, lugar). Abajo, las fuentes oficiales que se contrastan (DIAN, RUES, SECOP, Procuraduría, SIGEP) como placas con el nombre, qué se consulta y quién lo administra: no llevan logo, porque se consultan y no avalan la herramienta, y la sección lo dice. Cada placa enlaza al sitio de su entidad, en otra pestaña. Los logos viven en `public/aliados/` y son de sus dueños.
- «El recorrido de un peso»: los seis controles en orden (proveedor, asignación, factura, entrega, decisión, pago y tablero), cada uno con su ícono, una frase, las fuentes que usa y una cifra viva de la demo. Es la parte didáctica: quien nunca vio la plataforma entiende qué revisa y con qué.
- «Qué pasa según el semáforo»: verde, ámbar y rojo, con el rango de puntaje (sale de `parametros`), la consecuencia y cuántas facturas hay en cada nivel.
- Entradas por rol, como tarjetas: cada una dice qué hace ese rol y cuántos pendientes tiene hoy. Un clic y el jurado está adentro, sin contraseña.
- «Cómo probarlo en dos minutos», en 4 pasos.
- «Reiniciar la demo».

### Simulación de la emergencia

Para que un evaluador entienda el caso antes de entrar. Repasa en unos veinte segundos los datos de la hoja en orden de fecha, desde el sismo: la plata que entra y sale del fondo, cada asignación y cada factura, con el resultado que dio el motor (Para pago, En revisión, Retenida, Aprobada, Bloqueada). Arriba suben la cifra retenida y la línea contable. Se puede pausar, saltar al final y repetir; con movimiento reducido muestra de una vez el final. Al terminar ofrece la entrada por rol, con lo que cada rol tiene pendiente hoy. No guarda ni decide nada.

Bajo la barra de avance va un aviso que dice qué está pasando: «Reconstruyendo el libro del fondo», con un indicador de carga, el registro que va («18 de 61») y una frase que aclara que nadie decide ahí. Debajo, los tres tipos de registro (entra la plata, se asigna a proveedores, llegan las facturas), cada uno con lo que Centinela revisa y cuántos van cargados; el que se está cargando queda resaltado. En pausa dice «En pausa» y al terminar, «Listo: el libro quedó al día». En celular el libro pasa a fichas.

**Pantalla de carga completa** (13 de diciembre de 2026). Mientras se reconstruye el libro, una pantalla marino cubre todo y explica qué pasa por detrás: qué se repasa (los 61 registros, en orden de fecha, con las mismas reglas de la operación), los tres pasos con lo que Centinela comprueba en cada uno y cuántos lleva, el registro que se está revisando con su resultado, y las cifras que van (fondo, comprometido, bloqueadas, facturas, pasaron solas, en revisión y retenido). Se puede pausar, saltar al final o cerrar para ver el libro mientras carga (también con Escape); «Qué está pasando» la vuelve a abrir. Al terminar resume lo que pasó y ofrece «Ver el resultado». Es un diálogo: el foco queda dentro. Con movimiento reducido no aparece, porque la simulación salta de una vez al final. El indicador de carga es la única animación que se sale de los 150 ms.

### Inicio de cada rol: «Lo que tienes pendiente hoy»

Es una lista ordenada por riesgo: primero lo rojo, luego lo ámbar. Cada fila muestra:

- el objeto (factura, proveedor o asignación);
- el monto, en mono y alineado a la derecha;
- el semáforo, con su palabra;
- la razón en una línea («sobreprecio de 45 % +43»);
- una sola acción principal.

Una bandeja vacía dice «Nada pendiente» y muestra lo último que se resolvió.

### Control del gasto

Tablero interno para coordinadora, control interno y pagos, con la estructura del lienzo de wireframes del equipo. Arriba, una sola cifra protagonista con su frase («COP 350,75 M retenidos antes de pagarse») y, debajo, una línea contable: disponible − comprometido = saldo por asignar, y al margen lo entregado con constancia y lo girado. Luego, una barra por rubro, todas en la misma escala (comprometido en marino, girado en acento, entregado como línea fina y una marca vertical en el tope), con el estado del rubro en palabra, las alertas abiertas y la tabla de trazabilidad de cada gasto con sus soportes (asignación, entrega, DIAN), con filtros y búsqueda por NIT, factura o CUFE.

### Armazón de plataforma

Todas las pantallas comparten el mismo armazón. El encabezado, en marino, lleva la marca, el caso, la fecha de corte, la corrida, dónde se guardan las decisiones y la persona con su rol. El menú lateral es del rol: arriba va el grupo «Emergencia activa», con la simulación del sismo y el mapa (13 de diciembre de 2026: el reto habla del sismo, así que la emergencia abre el menú de todos los roles); sigue «Pendientes», con su conteo, y el resto del rol; abajo quedan el tablero público y «Cambiar de rol». Se puede plegar a solo íconos, y en pantallas angostas pasa a una franja horizontal. Cada página abre con su título, una línea de contexto y las acciones a la derecha.

Las secciones van en tarjetas blancas con título. La cifra protagonista va en una banda marino de altura moderada: importa, pero no domina la pantalla. La cuenta del fondo (disponible − comprometido = saldo) es una tarjeta de celdas. Los cuadros citan su fuente al pie.

### Emergencia activa: distintivo con pulso (13 de diciembre de 2026)

El encabezado dice en qué emergencia se está: una píldora con un punto rojo que late, «Emergencia activa», el nombre del caso y el día que va («día 80», contado desde `fecha_emergencia`). Es un enlace al mapa. La portada lleva el mismo distintivo sobre fondo claro, arriba del titular, y su primer botón es «Ver la simulación del sismo»; el segundo, «Ver el mapa». En el menú, el grupo «Emergencia activa» lleva el mismo punto.

El pulso es un anillo que crece y se desvanece cada 1,8 segundos. Es la segunda excepción a la regla de los 150 ms (la otra es el indicador de carga de la simulación) y se apaga con el movimiento reducido. No depende del color: siempre va con las palabras «Emergencia activa».

### Mapa de la emergencia (13 de diciembre de 2026)

`/mapa`, para todos los roles y sin iniciar sesión. Muestra el epicentro (ilustrativo, la demo no usa un sismo real) y un marcador por municipio de la muestra simulada del Reporte Situacional 054: rojo con «!» si tiene facturas retenidas, ámbar con «?» si tiene algo en revisión, verde si va al día, gris si no tiene gasto, y blanco con «–» si está fuera del reporte (Leticia). El signo acompaña siempre al color. Cada marcador abre un globo con lo comprometido, lo facturado y lo retenido.

Arriba, cuatro cifras (en el reporte, con gasto, con retenidas, fuera del reporte) y filtros. Abajo, la misma información en una tabla: es la alternativa accesible del mapa, y cada fila ubica su municipio en el mapa. Las teselas son de OpenStreetMap, con su atribución. Los marcadores pueden quedar a menos de 24 px entre sí porque su posición es geográfica (excepción «esencial» del criterio 2.5.8); la tabla da el mismo acceso con objetivos amplios.

### Inscripción de proveedores (13 de diciembre de 2026)

`/inscripcion`. El contratista la tiene en su menú como «Inscripción»; coordinación, control interno, operador y pagos la ven como «Inscripciones», solo de lectura.

- Tres pasos explicados arriba y, resaltado en una nota azul, el requisito: la empresa ya debe estar registrada como proveedor en el SECOP.
- Un campo para el NIT y «Consultar el NIT». Para probar sin una empresa real hay cuatro NIT ficticios: limpia, recién creada, sin renovar y una que no está en el SECOP.
- El resultado dice el semáforo con su palabra, el límite de contratación y, regla por regla, el dato, la fuente y si hay que revisar. La primera fila es el requisito del SECOP («Cumple» o «No cumple»). Si no cumple, aparece «No se puede inscribir» y no hay botón.
- Si cumple, se pide un correo y se confirma antes de inscribir.
- Abajo, «Estado de las inscripciones»: código, empresa, NIT, fecha, semáforo, límite y estado («Inscrito» o «Inscrito · revisar»), con enlace a la ficha.

### Tablas

Van dentro de una tarjeta, con encabezado en banda gris y solo reglas horizontales entre filas, sin renglones numerados. Los códigos (factura, proveedor, asignación) son fichas en mono; el semáforo es una píldora con punto y su palabra, y la fila en ámbar o en rojo lleva un filo de ese color a la izquierda. El expediente muestra el estado como un sello. Encima van el buscador y los filtros como pestañas con su conteo.

Las listas largas (facturas, proveedores, pendientes, trazabilidad y contratos del tablero público) se ordenan al pulsar el encabezado de la columna y se paginan; usan TanStack Table. Llegan en su orden por defecto (por riesgo en las bandejas) hasta que alguien pulsa un encabezado.

En celular (760 px o menos) las tablas de `TablaDatos` no se deslizan de lado: cada fila pasa a ser una ficha, con la columna principal como título, cada dato con su rótulo y la acción al pie. El puntaje se rotula «Riesgo» y al pasar el cursor dice «70 de 100».

### Detalle de una alerta

| Zona | Contenido |
|---|---|
| Arriba | Semáforo, puntaje y estado. Debajo, las seis etapas de la factura (cargada, DIAN, reglas, entrega, decisión, pago) con la actual resaltada, y un aviso de a quién le toca: «Es tu turno» o «Le toca a Pagos, con la segunda firma» |
| Por qué | Cada regla que se disparó, con su dato y su fuente: «Precio unitario COP 17.400, referencia COP 12.000 (+45 %)» |
| Evidencia | Factura en la DIAN (existe, emisor, total, eventos), entrega en terreno y asignación |
| Acciones | Aprobar con nota, pedir soporte o nota crédito, rechazar. Liberar una factura en rojo pide una segunda firma. Bajo los botones, una línea por opción dice qué pasa si se elige |
| Historial | Quién hizo qué y cuándo. No se puede editar |

### Rubros

Es una tabla, no un mosaico de tarjetas. Columnas: tope, comprometido, saldo, facturado, para pago, en revisión o retenido, uso del tope y estado. La barra de uso cambia a rojo al llegar al tope.

### Presupuesto y fuentes

- Tabla de rubros con tope, comprometido, saldo, facturado, pagado, para pago, en revisión o retenido y uso del tope. Es compacta para caber sin deslizarse desde 1280 px; el porcentaje del fondo va bajo el nombre del rubro y el estado (En alerta, Bloqueado) junto a la barra de uso. En celular cada rubro es una ficha.
- Tabla de movimientos: fecha, tipo, monto, actor, registro, respaldo verificado y destino. Un aporte sin respaldo se ve en ámbar y no suma.
- Por cada aporte: cuánto cuenta, cuánto se ha asignado con él, su saldo y la lista de asignaciones que financió. Responde «de dónde salió la plata».

### Movimientos del fondo (13 de diciembre de 2026)

- Módulo aparte, `/movimientos`, en el menú de la coordinadora, control interno, pagos y el operador. Arriba, la cuenta (entró con respaldo − salió = presupuesto del fondo) y tres pasos que explican qué es un movimiento.
- Formulario «Registrar» con dos pestañas: «Entra plata (aporte)» y «Sale plata (devolución o recorte)». Antes de confirmar muestra «Qué pasa si lo registras»: el fondo antes y después y los topes que cambian. Pide confirmación.
- Tabla con filtros (Todos, Entradas, Salidas, Sin respaldo) y buscador. La fila lleva al detalle (`/movimientos/[id]`): los datos, la traza, la verificación del respaldo (control interno) y, en las entradas, «De dónde salió la plata»: qué asignaciones se pagaron con ese aporte.

### Repartir el presupuesto entre rubros (13 de diciembre de 2026)

- En «Presupuesto», la coordinadora elige el rubro que cede y el que recibe y mueve un deslizador de medio punto en medio punto. La tabla «Cómo quedan los dos rubros» se actualiza al mover. Pide justificación y confirmación.
- Debajo, el historial de cambios con «Por revisar» o «Revisado» y quién lo revisó. Control interno marca la revisión.

### Ayudas que comparten todas las pantallas (13 de diciembre de 2026)

- **Etiquetas** para clasificar (rubro, tipo de movimiento, tipo de actor, fuente): fichas de tono neutro o azul, sin punto. No son estados: el semáforo sigue siendo la única píldora con punto y con rojo, ámbar o verde.
- **Gráfica por rubro**: cada barra tiene un color con sentido y su leyenda con palabra. El gris de fondo es el tope; lo comprometido toma el color del estado del rubro (verde abierto, ámbar en alerta, rojo bloqueado o sobrecomprometido); encima van lo entregado con constancia, en turquesa, y lo girado, en azul. El detalle con las cifras abre al pasar el cursor o enfocar **la barra**, no la fila.
- **Avisos que evitan errores**: al cargar una factura cuyo número o CUFE ya existe, el contratista ve el aviso antes de enviar; tras cargar, el formulario queda vacío para que un segundo clic no la repita.
- **Expediente**: la etapa 3 se llama «Revisión automática» y cada etapa explica qué pasó en ella. Si la factura está retenida o en revisión, un aviso arriba dice por qué, alerta por alerta con sus puntos.
- **Contratista**: sus facturas van en una tabla resumen (factura, ítem, valor, estado, en qué va, qué la frena) y la fila lleva al expediente con la traza.
- **Vista ciudadana**: el tablero público tiene salida visible al inicio y a «Cambiar de rol».
- **Accesibilidad (WCAG 2.2 AA)**: contraste de texto y de bordes de control (`--borde-control`), foco visible, objetivos de 24 px o más, rótulos en todos los campos, estados con palabra y no solo color, avisos con `role="status"` o `alert`, y sin desplazamiento horizontal a 375 px. Revisado con axe en veinte rutas a 1440 px y en las dieciséis principales a 375 px, sin infracciones. Queda por probar con un lector de pantalla real y con zoom del 200 %.
- **Migas de pan** sobre el título en todas las vistas menos la portada: «Inicio › Facturas › Expediente F08». Salen de la ruta y del menú del rol. El último tramo no es enlace y lleva `aria-current="page"`.
- **Ayuda de término**: un signo de pregunta junto a las palabras que un recién llegado no conoce (tope, fuente, puntaje, respaldo). Abre con el cursor, el foco o un toque, y cierra con Escape. El texto sale de un glosario único (`lib/demo/glosario.ts`).
- **Copiar**: un botón con el ícono de copiar junto a los NIT, los CUFE y los números de factura. Al pulsarlo cambia a un visto por dos segundos y avisa «Copiado» al lector de pantalla.
- **Fila entera clicable**: en las tablas con detalle, pulsar cualquier parte de la fila abre el mismo enlace que «Ver detalle». El enlace sigue ahí para el teclado.
- **Confirmación** antes de toda acción que no se puede deshacer: dice qué va a quedar registrado y a nombre de quién.

### Asignación

- Formulario corto: rubro, proveedor, monto, municipio y fuente. La fuente viene propuesta por orden de llegada y se puede cambiar.
- Debajo, las cinco revisiones en orden (tope, Reporte 054, límite del proveedor, fuente y semáforo), cada una con su dato: «Cabe: quedan COP 10.000.000 en el rubro. La paga M01».
- La decisión con su palabra: Aprobada, En revisión o Bloqueada.

### Proveedor

- Ficha con el semáforo, cada alerta y el dato que la explica.
- Fuente y fecha de cada dato («RUES, consultado el 12 dic 2026»).
- Botón «Refrescar», con su costo en créditos.
- En la lista de proveedores, el panel «Verificar un NIT real en fuentes oficiales»: consulta RUES y SECOP por medio de Croma y muestra, regla por regla, el dato, la fuente y si hay que revisar. Lo que una fuente no respondió sale como «Sin dato», nunca en verde. Los NIT de la demo (999…) no se consultan.

### Contratista

- Inscripción: NIT y correo para avisos. Nada más. Debajo, cada verificación con su fuente (RUES, DIAN, CIIU, SECOP), el semáforo con su palabra y el límite que le corresponde.
- Carga de factura: subir el XML o escribir el CUFE. Centinela llena el resto y muestra en el acto lo que dice la DIAN.
- Estado de cada factura, como una lista de pasos: cargada, verificada en la DIAN, precio y cupo, recibido en terreno, para pago, pagada. Si está retenida o en revisión, dice por qué.

### Entrega en terreno (revisor)

- Pantalla para celular: cantidad recibida (ya viene la esperada), estado, foto y confirmar. Si falta algo, pide observación y foto. Sin modo sin conexión en el MVP.
- **Acta con tres firmas** (13 de diciembre de 2026, como en el lienzo de Jean Pierre). La del revisor es su firma guardada y se aplica al confirmar. La del representante del proveedor en el sitio y la de quien recibe por la comunidad se ponen en pantalla: el nombre es obligatorio y el trazo se dibuja con el dedo o el mouse. Si la persona no puede dibujar, el nombre escrito vale como firma (así se puede firmar con teclado o lector de pantalla). El recuadro dice cuántas van («2 de 3») y el botón «Firmar y generar el acta» no se activa hasta tenerlas. El acta no se edita.
- Debajo, el historial de revisiones del revisor: una tabla de solo consulta con buscador, filtros por estado (Completa, En seguimiento, Con novedad) y la columna «Firmas · 3 de 3». La fila entera lleva a la página de la entrega (`/revisor/[id]`): lo que confirmó, las tres firmas, las fotos y qué pasó después con la factura. Las entregas que trae la hoja muestran firmas y fotos de ejemplo, y lo dicen.
- «Traer 3 entregas de ejemplo» es solo de la demo: simula que el contratista cargó tres facturas, para que haya entregas por confirmar. Lo dice al lado del botón.
- Un panel explica el reporte por WhatsApp para cuando no hay señal, marcado «En la hoja de ruta · aún no conectado».

### Tablero público

Ver [02-producto.md](02-producto.md). Barras por rubro, semáforo general, concentración por proveedor y tiempos.

## Recorrido guiado

La primera vez que entra cada rol, 3 o 4 pasos señalan la zona real de la pantalla. Se puede saltar y volver a abrir. En la demo son tres pasos numerados sobre la pantalla de inicio del rol; todavía no señalan cada zona.

Ejemplo, para control interno:

1. «Esta es tu bandeja. Lo rojo va primero.»
2. «Abre una alerta para ver por qué salió.»
3. «Decide: aprobar con nota, pedir soporte o rechazar. Todo queda registrado.»

## Herramientas

- Referencias: Mobbin (pantallas de productos reales), Are.na y Godly. Busquen software contable y periodismo de datos, no plantillas de tableros.
- Fuentes: Montserrat y Spline Sans Mono en Google Fonts.
- Componentes: Tailwind con los valores de arriba en el `tailwind.config`. Si se usa shadcn/ui, se cambian color, tipografía y radio en la primera hora.

## Lista de revisión antes de grabar

- [ ] No hay degradados, vidrio, brillos ni sombras grandes.
- [ ] No aparece Inter ni la fuente del sistema.
- [ ] Los datos de tabla están en tablas, no en tarjetas.
- [ ] El color solo aparece en estados y acciones, y cada estado tiene su palabra.
- [ ] Las cifras están alineadas y en formato colombiano.
- [ ] No hay emojis, íconos decorativos ni textos de relleno.
- [ ] Las animaciones solo muestran cambios de estado.
- [ ] Una persona ajena al equipo entiende cada pantalla en cinco segundos.
