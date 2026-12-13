# 06 · Diseño

Centinela controla dinero público y se ve como una plataforma institucional: menú lateral marino de alto completo con la marca, secciones blancas de esquinas amplias sobre fondo gris claro y tarjetas de cifra con tinte, con los colores de la bandera como señales. Rediseño híbrido decidido el 13 de diciembre de 2026: toma la forma de una referencia de producto (menú oscuro, píldoras, cifras en color) con los colores institucionales. Conserva del libro contable las cifras alineadas, la cifra protagonista y la cuenta del fondo. El color se reserva para lo que significa algo: el semáforo y las acciones.

## Por qué importa

Una interfaz se ve «hecha con IA» cuando todo queda con los valores por defecto. El jurado verá 9 equipos con la misma idea, así que verse distinto y serio suma en Ejecución. Las señales que hay que evitar:

- tonos morados, degradados y fondos con brillos;
- la fuente Inter en todo;
- filos de color a la izquierda de filas y tarjetas, y bordes en cada pieza: el borde es solo de las secciones;
- tarjetas muy redondeadas con sombras grandes y efecto de vidrio;
- íconos de adorno que no nombran nada, emojis en los títulos y textos como «¡Bienvenido! 🚀»;
- animaciones de aparición en cada elemento;
- tablas que parecen pegadas de una hoja de cálculo, o partidas en mosaicos de tarjetas, y mucho espacio vacío.

## Valores

| Decisión | Valor |
|---|---|
| Fondo | Gris claro `#F3F5F8`; el contenido va en secciones blancas `#FFFFFF`. Menú lateral y titular en marino `#0A2240`; gris `#F7F8FA` en los encabezados de tabla y en las piezas dentro de una sección |
| Texto | Tinta `#0B0D10`. Secundario `#4A5261` |
| Líneas | `#DDE2EA`, de 1 px, **solo en el contorno de las secciones** (tarjetas, tablas, cuenta del fondo) y en los campos de formulario. `#E9ECF1` entre filas. Dentro de una sección, las piezas se separan por fondo, no por borde. Sin filos de color a la izquierda |
| Acento | Azul institucional `#0B55B8` (`#083C82` al pasar el cursor y en texto sobre el tinte `#E8F1FC`), solo para acciones, enlaces y la sección activa del menú (píldora azul con texto blanco). El filtro activo y el botón principal de la portada van en marino. Sin tonos morados |
| Señal | Amarillo `#FFD100` sobre marino: la frase del titular, los íconos de etapa y el conteo del menú. No es un estado. Bajo la marca, en el menú, va un filo tricolor corto (amarillo, azul `#003893` y rojo `#CE1126`, en proporción 2:1:1) |
| Tintes de cifra | Las tarjetas de cifra de la cuenta del fondo y de la portada llevan tinte: disponible en azul `#E3EBF8`, comprometido en amarillo `#FFF3C2`, saldo y lo demás en gris `#F7F8FA` o blanco. El rojo no se usa como tinte de cifra: es del semáforo |
| Rojo | Texto `#C8102E` sobre `#FFE1E4`. Fila de tabla en rojo: fondo `#FFF4F5` |
| Ámbar | Texto `#8A5000` sobre `#FFE7A3`. Fila de tabla en ámbar: fondo `#FFF8E6` |
| Verde | Texto `#086B35` sobre `#D5F2DF` |
| Tipografía | Plus Jakarta Sans para todo el texto: seminegra (peso 650) en titulares y en la cifra protagonista, con el espaciado algo cerrado, y normal en el cuerpo. La negrita del cuerpo es seminegra (600), nunca negra: una pantalla de trabajo llena de letra pesada cansa. Spline Sans Mono para cifras, NIT, CUFE y códigos, con números tabulares y cero sin barra |
| Formas | Esquinas de 16 px en secciones y tablas, 20 px en el menú lateral, 12 px en piezas internas y 10 px en campos. Botones, filtros, buscador, fichas, estados y conteos en píldora. Una sombra leve (`0 1px 2px`) solo en las secciones. Sin degradados ni vidrio |
| Íconos | De línea, dibujados en el proyecto, solo donde nombran algo: el menú, el buscador, el orden de una columna y la flecha de una acción. Sin emojis |
| Marca | Escudo amarillo con una «C» marino que hace de ojo vigía y un punto rojo, más la palabra CENTINELA en negrita, en mayúsculas espaciadas. Es original: no copia el escudo nacional ni el de ninguna entidad. El mismo escudo es el favicon |
| Espaciado | Múltiplos de 4 px. Filas de tabla de unos 46 px: holgadas, sin desperdiciar pantalla |
| Cifras | Pesos con punto de miles (COP 1.250.000), alineadas a la derecha |
| Movimiento | Solo para cambios de estado, en 150 ms o menos. Se respeta el movimiento reducido. Única excepción: el indicador de carga de la simulación, que gira mientras corre |
| Textos | En español, con datos reales de la demo y verbos claros: «Asignar», «Retener factura», «Liberar con justificación». Nada de relleno |

**El color nunca va solo.** Cada estado es una píldora de fondo con su palabra, sin punto ni borde:

| Objeto | Rojo | Ámbar | Verde |
|---|---|---|---|
| Proveedor | Rojo · revisar antes de comprometer | Amarillo · aviso | Verde |
| Asignación | Bloqueada | En revisión | Aprobada |
| Factura | Retenida | En revisión | Para pago |
| Rubro | Bloqueado o Sobrecomprometido | En alerta | Abierto |

## Pantallas

Los roles y el flujo de las pantallas siguen el lienzo de Jean Pierre, [«Centinela · Presupuesto y alertas»](https://claude.ai/artifact/HRnveUVkPXDuXX1eEJWA2r): 68 pantallas para gobierno, proveedor, revisor en terreno y público. El prototipo inicial de Wally ya no se usa. El estilo, las palabras del semáforo, las reglas y las cifras son los de este documento, de [03-logica-de-negocio.md](03-logica-de-negocio.md) y de la hoja: el prototipo se ajusta a ellos, no al revés. Decidido el 12 de diciembre de 2026. En la aplicación se dice «asignación» donde el lienzo dice «orden de compra».

### Portada de la demo

Es una landing editorial, sin el menú lateral. Decidido el 13 de diciembre de 2026.

- Arriba, a sangre y de alto casi completo, una foto real de Bogotá con los cerros orientales y Monserrate (`public/portada/bogota-monserrate.jpg`, aportada por el equipo), bajo un velo marino plano al 42 % para que el texto blanco se lea. Encima, una reja de líneas finas con cruces en las esquinas; en sus celdas, rótulos cortos en mayúsculas (el fondo y el caso, qué se revisa, el año) y una frase de qué hace. El titular «Cada peso, revisado antes de pagarse» va grande, en mayúsculas y en blanco. Abajo van los botones «Ver la emergencia en 20 segundos» y «Entrar con un rol», y arriba la marca con los enlaces a la simulación, al tablero público y a la página de entrada por rol.
- Debajo, secciones editoriales en dos columnas: el rótulo o un titular grande a la izquierda y el contenido a la derecha. La primera, «Archivo del fondo», tiene la frase de qué hace Centinela y tres cifras vivas (fondo disponible, retenido antes de pagarse y facturas revisadas). La segunda, «La factura que llegó dos veces», tiene el caso del día: la factura repetida que el motor retuvo («COP 34.000.000 que no se pagaron dos veces»), con los dos renglones del libro y un enlace que abre su expediente como control interno. Si ya no hay una repetida retenida, el titular es el total retenido.
- Botón «Simular la emergencia»: abre la simulación (ver abajo), que termina en la elección de rol.
- Segunda sección, «Hecho para el reto 03, Reconstrucción»: dos filas en una tarjeta. Arriba, el evento, con los logos oficiales de GovTech Summit (por Colombiatech), ClickHouse, Croma y la Universidad del Rosario, y PNUD · SIGOB con su nombre; cada uno con su papel (evento, entidad del reto, sponsor del reto, datos del Estado, lugar). Abajo, las fuentes oficiales que se contrastan (DIAN, RUES, SECOP, Procuraduría, SIGEP) como placas con el nombre, qué se consulta y quién lo administra: no llevan logo, porque se consultan y no avalan la herramienta, y la sección lo dice. Cada placa enlaza al sitio de su entidad, en otra pestaña. Los logos viven en `public/aliados/` y son de sus dueños.
- «El recorrido de un peso»: los seis controles en orden (proveedor, asignación, factura, entrega, decisión, pago y tablero), cada uno con su ícono, una frase, las fuentes que usa y una cifra viva de la demo. Es la parte didáctica: quien nunca vio la plataforma entiende qué revisa y con qué.
- «Qué pasa según el semáforo»: verde, ámbar y rojo, con el rango de puntaje (sale de `parametros`), la consecuencia y cuántas facturas hay en cada nivel.
- La portada no lleva las entradas por rol ni «Cómo probarlo»: «Entrar con un rol» lleva a su propia página, `/entrar` (decidido el 13 de diciembre de 2026).

### Entrar con un rol (`/entrar`)

- Entradas por rol, como tarjetas: cada una dice qué hace ese rol y cuántos pendientes tiene hoy. Un clic y el jurado está adentro, sin contraseña.
- «Datos de la demo», con el botón «Reiniciar la demo».
- «Cambiar de rol», en el menú, vuelve aquí.

### Simulación de la emergencia

Para que un evaluador entienda el caso antes de entrar. Repasa en unos veinte segundos los datos de la hoja en orden de fecha, desde el sismo: la plata que entra y sale del fondo, cada asignación y cada factura, con el resultado que dio el motor (Para pago, En revisión, Retenida, Aprobada, Bloqueada). Arriba suben la cifra retenida y la línea contable. Se puede pausar, saltar al final y repetir; con movimiento reducido muestra de una vez el final. Al terminar ofrece la entrada por rol, con lo que cada rol tiene pendiente hoy. No guarda ni decide nada.

Bajo la barra de avance va un aviso que dice qué está pasando: «Reconstruyendo el libro del fondo», con un indicador de carga, el registro que va («18 de 61») y una frase que aclara que nadie decide ahí. Debajo, los tres tipos de registro (entra la plata, se asigna a proveedores, llegan las facturas), cada uno con lo que Centinela revisa y cuántos van cargados; el que se está cargando queda resaltado. En pausa dice «En pausa» y al terminar, «Listo: el libro quedó al día».

«El libro en el tiempo» lo muestra en un gráfico que se va dibujando con la simulación: tres líneas sobre todo el periodo (fondo vigente, comprometido y retenido antes de pagarse, en millones al cierre de cada día) y, debajo, un punto por registro en el color de su resultado (pasó, en revisión, retenida o bloqueada), con la palabra y el conteo en la leyenda. Al pasar el cursor por un día o un punto se ven sus cifras. Debajo quedan los últimos cinco renglones del libro en tabla; en celular pasan a fichas.

### Inicio de cada rol: «Lo que tienes pendiente hoy»

Es una lista ordenada por riesgo: primero lo rojo, luego lo ámbar. Cada fila muestra:

- el objeto (factura, proveedor o asignación);
- el monto, en mono y alineado a la derecha;
- el semáforo, con su palabra;
- la razón en una línea («sobreprecio de 45 % +43»);
- una sola acción principal.

Una bandeja vacía dice «Nada pendiente» y muestra lo último que se resolvió.

### Control del gasto

Tablero interno para coordinadora, control interno y pagos, con la estructura del lienzo de wireframes del equipo. Arriba, una sola cifra protagonista con su frase («COP 350,75 M retenidos antes de pagarse») y, debajo, «Cómo va el fondo»: el disponible como una barra partida en girado, entregado por pagar, comprometido sin entregar y saldo por asignar, en una escala de marino a azul claro (más oscuro, más avanzado), con su porcentaje en cada parte y la cifra en la leyenda. Luego, el gráfico de rubros, todos en la misma escala y con eje en millones: el tope como fondo azul claro, el avance encima con los mismos tres tonos y una marca vertical en el tope; a la derecha, el uso del tope y el estado del rubro en palabra. Los gráficos no llevan párrafos de explicación: la leyenda los nombra, y al pasar el cursor o enfocar con el teclado cada marca muestra sus cifras. Siguen las alertas abiertas y la tabla de trazabilidad de cada gasto con sus soportes (asignación, entrega, DIAN), con filtros y búsqueda por NIT, factura o CUFE.

### Armazón de plataforma

Todas las pantallas comparten el mismo armazón, sin encabezado superior (salvo el tablero público, que va a pantalla completa con su franja). El menú lateral marino, de alto completo y con esquinas redondeadas, lleva arriba la marca con el filo tricolor. Debajo, el grupo «Trabajo» es del rol: «Pendientes» va primero, con su conteo. Luego, en el grupo «Demo», quedan el tablero público, la simulación y «Cambiar de rol». Se puede plegar a solo íconos, y en pantallas medianas pasa a una franja marino horizontal. Sobre el contenido va una barra clara con el caso, la fecha de corte, la corrida, dónde se guardan las decisiones y la persona con su rol. Cada página abre con su título, una línea de contexto y las acciones a la derecha.

Las secciones van en tarjetas blancas con título, y son lo único con borde. La cifra protagonista va en una tarjeta marino de altura moderada: importa, pero no domina la pantalla. La cuenta del fondo (disponible − comprometido = saldo) es una sección con tarjetas de cifra con tinte. Los cuadros citan su fuente al pie.

### Tablas

Van dentro de una tarjeta, con encabezado en banda gris y solo reglas horizontales entre filas, sin renglones numerados. Los códigos (factura, proveedor, asignación) son fichas en mono; el semáforo es una píldora de fondo con su palabra, y la fila en ámbar o en rojo lleva un fondo tenue de ese color, sin filo. El expediente muestra el estado como un sello, más grande que la píldora. Encima van el buscador y los filtros como píldoras con su conteo; el activo, en marino.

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

Tres vistas del mismo cuadre, como en el lienzo, con fichas en píldora arriba:

- **Estado de cuenta** (la que abre): cada rubro como una pista cuyo largo es su tope, a escala del mayor; el relleno es lo comprometido y una raya punteada marca la alerta (`alerta_bp`). Al lado, el porcentaje de uso y el estado con su palabra. Debajo, una tabla en árbol: el total de la emergencia, cada rubro con % vigente, tope, comprometido, saldo, facturado, para pago, pagado y estado; al desplegarlo, a quién se le asignó y, al desplegar cada proveedor, sus facturas con su estado.
- **Reparto**: porcentaje inicial, cambio, porcentaje vigente, aportes con destino y tope de cada rubro, con la parte del fondo en barra; los cambios al reparto registrados, y el cuadre completo (tope, comprometido, saldo, facturado, pagado, para pago, en revisión o retenido y uso del tope), compacto para caber sin deslizarse desde 1280 px. En celular cada rubro es una ficha.
- **Fondos en el tiempo**: las entradas y salidas en orden de fecha, con el total que va sumando; un aporte sin respaldo se ve en ámbar y «no suma aún». Debajo, la tabla de movimientos (fecha, tipo, monto, actor, registro, respaldo y destino) y, por cada aporte, cuánto cuenta, cuánto se ha asignado con él, su saldo y las asignaciones que financió: «de dónde salió la plata».

### Asignación

- Formulario corto: rubro, proveedor, monto, municipio y fuente. La fuente viene propuesta por orden de llegada y se puede cambiar.
- Debajo, las cinco revisiones en orden (tope, Reporte 054, límite del proveedor, fuente y semáforo), cada una con su dato: «Cabe: quedan COP 10.000.000 en el rubro. La paga M01».
- La decisión con su palabra: Aprobada, En revisión o Bloqueada.

### Proveedor

- Ficha con el semáforo, cada alerta y el dato que la explica.
- Fuente y fecha de cada dato («RUES, consultado el 12 dic 2026»).
- Botón «Refrescar», con su costo en créditos.
- En la lista de proveedores, arriba a la derecha, el semáforo en tres indicadores (Rojo, Amarillo, Verde) con cuántos proveedores hay en cada uno; al pasar el cursor o enfocarlos, un globo explica qué pone a un proveedor en ese color.
- Junto a ellos, el botón «Verificar un NIT real», que abre en un modal «Verificar un NIT real en fuentes oficiales»: consulta RUES y SECOP por medio de Croma y muestra, regla por regla, el dato, la fuente y si hay que revisar. Lo que una fuente no respondió sale como «Sin dato», nunca en verde. Los NIT de la demo (999…) no se consultan.

### Contratista

- Inscripción: NIT y correo para avisos. Nada más. Debajo, cada verificación con su fuente (RUES, DIAN, CIIU, SECOP), el semáforo con su palabra y el límite que le corresponde.
- Carga de factura: subir el XML o escribir el CUFE. Centinela llena el resto y muestra en el acto lo que dice la DIAN.
- Estado de cada factura, como una lista de pasos: cargada, verificada en la DIAN, precio y cupo, recibido en terreno, para pago, pagada. Si está retenida o en revisión, dice por qué.

### Entrega en terreno (revisor)

- Pantalla para celular: cantidad recibida (ya viene la esperada), estado, foto y confirmar. Si falta algo, pide observación y foto. Sin modo sin conexión en el MVP.

### Tablero público

Ver [02-producto.md](02-producto.md). Va a pantalla completa, sin menú lateral: arriba, una franja marino con la marca y los enlaces a la portada, a la simulación y a entrar con un rol (o volver al trabajo, si ya hay uno). Gráficos antes que cifras sueltas, todos con sus datos al pasar el cursor (`components/graficos.tsx`):

- «Cómo va el fondo» y «En qué se gasta», los mismos gráficos del control del gasto.
- «Cómo va cada factura»: un punto por factura, en el color de su estado (pagada en marino; para pago, en revisión y retenida con los colores del semáforo), con la leyenda que da la palabra, el conteo y el porcentaje.
- «A quién se le asigna»: los proveedores en orden de monto asignado, en barras de un solo tono; los que pasan de siete se agrupan en «Otros». El semáforo del proveedor que no está en verde va con su palabra.
- «Facturas en el tiempo»: el valor facturado por día, en columnas apiladas por estado.
- Debajo, la tabla de contratos con su descarga en CSV, para quien quiera las cifras exactas.

## Recorrido guiado

La primera vez que entra cada rol, 3 o 4 pasos señalan la zona real de la pantalla. Se puede saltar y volver a abrir. En la demo son tres pasos numerados sobre la pantalla de inicio del rol; todavía no señalan cada zona.

Ejemplo, para control interno:

1. «Esta es tu bandeja. Lo rojo va primero.»
2. «Abre una alerta para ver por qué salió.»
3. «Decide: aprobar con nota, pedir soporte o rechazar. Todo queda registrado.»

## Herramientas

- Referencias: Mobbin (pantallas de productos reales), Are.na y Godly. Busquen software contable y periodismo de datos, no plantillas de tableros.
- Fuentes: Plus Jakarta Sans y Spline Sans Mono en Google Fonts.
- Componentes: Tailwind con los valores de arriba en el `tailwind.config`. Si se usa shadcn/ui, se cambian color, tipografía y radio en la primera hora.

## Lista de revisión antes de grabar

- [ ] No hay degradados, vidrio, brillos ni sombras grandes.
- [ ] No aparece Inter ni la fuente del sistema: todo el texto en Plus Jakarta Sans y las cifras en Spline Sans Mono.
- [ ] Solo las secciones tienen borde; no hay filos de color a la izquierda.
- [ ] Los datos de tabla están en tablas, no en tarjetas.
- [ ] El color solo aparece en estados y acciones, y cada estado tiene su palabra.
- [ ] Las cifras están alineadas y en formato colombiano.
- [ ] No hay emojis, íconos decorativos ni textos de relleno.
- [ ] Las animaciones solo muestran cambios de estado.
- [ ] Cada gráfico tiene leyenda con palabras y muestra sus cifras al pasar el cursor y con el teclado.
- [ ] Una persona ajena al equipo entiende cada pantalla en cinco segundos.
