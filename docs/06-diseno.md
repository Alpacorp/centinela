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
| Señal | Amarillo `#FFD100` sobre marino: la frase del titular, los íconos de etapa y el conteo del menú. No es un estado. En el borde superior del menú va una franja tricolor de 6 px a todo el ancho (amarillo, azul `#003893` y rojo `#CE1126`, en proporción 2:1:1, en bandas planas) |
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
| Nivel del proveedor y puntaje de la factura | Riesgo alto | Por revisar | Sin alertas |
| Asignación | Bloqueada | En revisión | Aprobada |
| Factura | Retenida | En revisión | Para pago |
| Rubro | Bloqueado o Sobrecomprometido | En alerta | Abierto |

Los niveles (Rojo, Amarillo o Ámbar, Verde en `docs/03`) no se muestran con el nombre del color sino con lo que significan: «Riesgo alto», «Por revisar» y «Sin alertas» (13 de diciembre de 2026, a pedido del equipo). Los datos y las reglas no cambian; la palabra sale de `palabraVisible` en `components/ui.tsx`.

## Pantallas

Los roles y el flujo de las pantallas siguen el lienzo de Jean Pierre, [«Centinela · Presupuesto y alertas»](https://claude.ai/artifact/HRnveUVkPXDuXX1eEJWA2r): 68 pantallas para gobierno, proveedor, revisor en terreno y público. El prototipo inicial de Wally ya no se usa. El estilo, las palabras del semáforo, las reglas y las cifras son los de este documento, de [03-logica-de-negocio.md](03-logica-de-negocio.md) y de la hoja: el prototipo se ajusta a ellos, no al revés. Decidido el 12 de diciembre de 2026. En la aplicación se dice «asignación» donde el lienzo dice «orden de compra».

### Portada de la demo

Es una landing editorial, sin el menú lateral. Decidido el 13 de diciembre de 2026.

- Arriba, a sangre y de alto casi completo, una foto real del paisaje del Eje Cafetero, con montañas verdes y neblina en el valle (`public/portada/paisaje-cafetero.webp`, aportada por el equipo, 13 de diciembre de 2026), bajo un velo marino plano al 55 % para que el texto blanco se lea. Encima, una reja de líneas finas con cruces en las esquinas; en sus celdas, rótulos cortos en mayúsculas (el fondo y el caso, qué se revisa, el año) y una frase de qué hace. El titular «Cada peso tiene un propósito» (13 de diciembre de 2026; antes «Cada peso, revisado antes de pagarse») va grande, en mayúsculas y en blanco. Los titulares grandes de la portada llevan el interletrado casi normal y algo de aire entre líneas, para que se lean bien. Abajo van los botones «Ver la emergencia en 20 segundos» y «Entrar con un rol», y arriba la marca con los enlaces a la simulación, al tablero público y a la página de entrada por rol.
- Debajo, secciones editoriales en dos columnas: el rótulo o un titular grande a la izquierda y el contenido a la derecha. La primera, «Archivo del fondo», tiene la frase de qué hace Centinela y tres cifras vivas (fondo disponible, retenido antes de pagarse y facturas revisadas). La segunda lleva un titular sobre lo que hace la plataforma, «Control eficiente sobre los recursos» (13 de diciembre de 2026), y a la derecha el caso del día: la factura repetida que el motor retuvo («COP 34.000.000 que no se pagaron dos veces»), con los dos renglones del libro y un enlace que abre su expediente como control interno. Si ya no hay una repetida retenida, se muestra el total retenido.
- Botón «Simular la emergencia»: abre la simulación (ver abajo), que termina en la elección de rol.
- «El recorrido de un peso», en **bento** (13 de diciembre de 2026): los seis controles en orden (proveedor, asignación, factura, entrega, decisión, pago y tablero), A la izquierda, a todo lo alto y en tinte amarillo, «El semáforo de las facturas»: un semáforo de verdad, una caja marina vertical con tres focos (rojo, ámbar y verde, de arriba abajo) que llevan cuántas facturas hay en cada color; al lado de cada foco, su palabra en píldora, la cifra con lo que pasó («13 retenidas») y qué se hace con ellas. Nada se entiende solo por el color. Abajo, el total contrastado en grande. A la derecha, los seis pasos en dos columnas, cada uno con su número (1 a 6) en un círculo marino, una frase, las fuentes que usa y una cifra viva de la demo; el último lleva el enlace al tablero público. En pantallas medianas el semáforo pasa arriba de los pasos y en el celular todo va en una columna. Es la parte didáctica: quien nunca vio la plataforma entiende qué revisa y con qué.
- «Qué pasa según el semáforo»: verde, ámbar y rojo, con el rango de puntaje (sale de `parametros`), la consecuencia y cuántas facturas hay en cada nivel.
- Al final, después del semáforo (13 de diciembre de 2026), «Hecho para el reto 03, Reconstrucción»: dos filas en una tarjeta. Arriba, el evento, con los logos oficiales de GovTech Summit (por Colombiatech), ClickHouse, Croma y la Universidad del Rosario, y PNUD · SIGOB con su nombre; cada uno con su papel (evento, entidad del reto, sponsor del reto, datos del Estado, lugar). Abajo, las fuentes oficiales que se contrastan (DIAN, RUES, SECOP, Procuraduría, SIGEP) como placas con el nombre, qué se consulta y quién lo administra: no llevan logo, porque se consultan y no avalan la herramienta, y la sección lo dice. Cada placa enlaza al sitio de su entidad, en otra pestaña. Los logos viven en `public/aliados/` y son de sus dueños.
- Cierra con el pie de página común de la plataforma.
- La portada no lleva las entradas por rol ni «Cómo probarlo»: «Entrar con un rol» lleva a su propia página, `/entrar` (decidido el 13 de diciembre de 2026).

### Entrar con un rol (`/entrar`)

- Entradas por rol, como tarjetas: cada una dice qué hace ese rol y cuántos pendientes tiene hoy. Un clic y el jurado está adentro, sin contraseña.
- «Datos de la demo», con el botón «Reiniciar la demo».
- «Cambiar de rol», en el menú, vuelve aquí.

### Activar la simulación

`/activar` (13 de diciembre de 2026, a pedido de Alejandro): antes de entrar con un rol, una vista con un solo botón en el centro, «Activar la simulación del sismo», que lleva a la simulación. Los dos botones «Entrar con un rol» de la portada llevan aquí. Es la única vista, con la portada, sin migas de pan ni menú: el pedido fue «un botón en el centro sin nada más». Lleva un título solo para lectores de pantalla.

### Simulación de la emergencia

Para que un evaluador entienda el caso antes de entrar. Repasa en unos veinte segundos los datos de la hoja en orden de fecha, desde el sismo: la plata que entra y sale del fondo, cada asignación y cada factura, con el resultado que dio el motor (Para pago, En revisión, Retenida, Aprobada, Bloqueada). Se puede pausar, saltar al final y repetir. Al terminar, una franja marino dice que el fondo quedó al día y lleva el botón «Ir a la navegación por roles» (a `/entrar`), que también sale arriba junto a «Repetir». Con movimiento reducido muestra de una vez el final.

**Una sola vista** (13 de diciembre de 2026, a pedido de Alejandro: antes había una pantalla de carga marino encima del libro; se unieron, con menos texto y más indicadores). De arriba abajo:

1. **Estado.** Una franja azul claro (verde al terminar) con el indicador de carga, «Reconstruyendo el libro del fondo», la fecha, el día y el registro que va («2026-08-28 · día 19 · registro 10 de 61»), la barra de avance y el registro de ese instante con su resultado. La franja no cambia de alto mientras corre: el registro del instante va en una línea en escritorio y en dos como mucho en celular. Ya no lleva las tres tarjetas de tipo de registro, que hacían saltar la vista al cambiar de una a otra (13 de diciembre de 2026, a pedido de Alejandro).
2. **Cuatro indicadores**, con la misma clave de color del gráfico: Presupuesto (plata con respaldo), Asignado (y qué porcentaje del presupuesto), Facturado (y qué porcentaje de lo asignado) y, en marino con la señal amarilla, Retenido antes de pagarse (y qué porcentaje de lo facturado). Cada uno lleva su barra.
3. **«Presupuesto, asignado y facturado»**: el gráfico que se va dibujando con la simulación. Cuatro líneas sobre todo el periodo (presupuesto, asignado, facturado y retenido, en millones al cierre de cada día) y, debajo, un punto por registro en el color de su resultado, con la palabra y el conteo en la leyenda. Al pasar el cursor por un día sale su fecha y las cifras.
4. **«Qué pasó con cada registro»**, al lado: una barra de partes para las facturas (para pago, en revisión, retenidas) y otra para las asignaciones (con cupo, bloqueadas), cada parte con su palabra y su número.
5. **Los últimos renglones**, en tabla. La simulación ya no lleva tarjetas de rol: al terminar, la franja de estado invita a entrar con el selector de roles del encabezado.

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

Todas las pantallas comparten el mismo armazón, sin encabezado superior (salvo el tablero público, que va a pantalla completa con su franja). El menú lateral marino, de alto completo y con esquinas redondeadas, lleva en su borde superior la franja tricolor y, debajo, la marca. Debajo, el grupo «Emergencia activa», con la simulación del sismo y el mapa, abre el menú de todos los roles (13 de diciembre de 2026: el reto habla del sismo). Sigue el grupo «Tableros», con las vistas de cifras e indicadores para consultar: control del gasto, presupuesto (con «Reasignar entre rubros») y el tablero público. Luego el grupo «Trabajo», del rol: «Pendientes» va primero, con su conteo, y siguen movimientos, facturas y proveedores, con «Asignaciones» e «Inscripciones» como subsecciones de proveedores; las migas lo dicen: «Inicio › Proveedores › Asignaciones» (13 de diciembre de 2026). El revisor tiene «Mis entregas» con la subsección «Historial». El contratista tiene «Inscripción» primero y «Mis facturas» después. Las opciones de la demo ya no van al pie del menú (13 de diciembre de 2026): están en el botón «Demo» de la barra de arriba, junto a la persona, con dónde se guarda la corrida, «Guía de esta vista» (solo donde hay guía), «Ver de nuevo las guías», el tablero público (si el rol no tiene el grupo «Tableros») y «Cambiar de rol» (o, sin rol, la portada y «Entrar con un rol»). Se puede plegar a solo íconos. En tableta y celular (hasta 980 px) pasa a una franja marino arriba con la marca y un botón de hamburguesa; el menú completo se despliega hacia abajo, en vertical y con sus grupos, y se cierra al elegir una vista o con Escape (13 de diciembre de 2026). Sobre el contenido va una barra clara con el distintivo «Emergencia activa», la fecha de corte, el botón «Demo» y la persona con su rol. El distintivo es un **selector de emergencias** (13 de diciembre de 2026): abre la lista con la activa, el sismo del Eje Cafetero, con enlaces a su simulación y su mapa, y otras de ejemplo marcadas «ejemplo · sin datos en la demo», para mostrar que la información va por emergencia. Cada página abre con su título, una línea de contexto y las acciones a la derecha. Todas cierran con el mismo **pie de página**, sobre el fondo gris y sin borde: la marca y su frase, accesos a la portada, la simulación, el mapa, el tablero público, «Entrar con un rol» y el código abierto, y la nota de que las cifras van en pesos colombianos, los datos son ficticios y una alerta pide revisar, no acusa (13 de diciembre de 2026).

Arriba a la derecha va el **selector de roles** (13 de diciembre de 2026): un menú propio, no el desplegable del navegador. El botón muestra el avatar, el nombre y el rol de quien está usando la plataforma, o «Entrar con un rol» si nadie ha entrado. Abre la lista «Entrar como» con todos los usuarios de demostración (coordinadora, control interno 1 y 2, pagos, contratista, revisor y ciudadanía), cada uno con su ícono, su rol y cuántos pendientes tiene hoy; el actual va marcado. Al elegir otro rol lleva a su inicio; entre personas del mismo rol se queda en la página. Se maneja con flechas, Inicio, Fin y Escape, y se cierra al pulsar fuera. Reemplaza las tarjetas de rol que tenía la simulación; la portada y `/entrar` conservan las suyas.

Las secciones van en tarjetas blancas con título, y son lo único con borde. La cifra protagonista va en una tarjeta marino de altura moderada: importa, pero no domina la pantalla. La cuenta del fondo (disponible − comprometido = saldo) es una sección con tarjetas de cifra con tinte. Los cuadros citan su fuente al pie.

### Emergencia activa: distintivo con pulso (13 de diciembre de 2026)

El encabezado dice en qué emergencia se está: una píldora con un punto rojo que late, «Emergencia activa», el nombre del caso y el día que va («día 80», contado desde `fecha_emergencia`). Es un enlace al mapa. La portada lleva el mismo distintivo sobre fondo claro, arriba del titular, y su primer botón es «Ver la simulación del sismo»; el segundo, «Ver el mapa». En el menú, el grupo «Emergencia activa» lleva el mismo punto.

El pulso es un anillo que crece y se desvanece cada 1,8 segundos. Es la segunda excepción a la regla de los 150 ms (la otra es el indicador de carga de la simulación) y se apaga con el movimiento reducido. No depende del color: siempre va con las palabras «Emergencia activa».

### Mapa de la emergencia (13 de diciembre de 2026)

`/mapa`, para todos los roles y sin iniciar sesión. Muestra el epicentro (ilustrativo, la demo no usa un sismo real) y un marcador por municipio de la muestra simulada del Reporte Situacional 054: rojo con «!» si tiene facturas retenidas, ámbar con «?» si tiene algo en revisión, verde si va al día, gris si no tiene gasto, y blanco con «–» si está fuera del reporte (Leticia). El signo acompaña siempre al color. Cada marcador abre un globo con lo comprometido, lo facturado y lo retenido.

La emergencia se anuncia una sola vez, con el distintivo del armazón: la página no repite la alerta en una franja propia (13 de diciembre de 2026); la fecha del sismo y el día van en el subtítulo. Arriba, cuatro cifras (en el reporte, con gasto, con retenidas, fuera del reporte) y filtros. Abajo, la misma información en una tabla: es la alternativa accesible del mapa, y cada fila ubica su municipio en el mapa. Las teselas son de OpenStreetMap, con su atribución. Los marcadores pueden quedar a menos de 24 px entre sí porque su posición es geográfica (excepción «esencial» del criterio 2.5.8); la tabla da el mismo acceso con objetivos amplios.

### Inscripción de proveedores (13 de diciembre de 2026)

`/inscripcion`. El contratista la tiene en su menú como «Inscripción» («Inscribir tu empresa»); la coordinadora y control interno, como «Inscripciones», con «Registrar un proveedor nuevo» a partir del NIT (13 de diciembre de 2026). Pagos y el operador la ven solo de lectura, con un botón para probarla como coordinadora.

- Arriba, los tres pasos en una tira que marca en cuál se va (escribir el NIT, mirar qué dicen las fuentes, inscribirla), cada uno con una frase corta.
- Debajo, en una tarjeta, el formulario a la izquierda y, a la derecha, «Qué se consulta»: SECOP (requisito), RUES, DIAN y SIGEP en fichas, y la nota de que lo que no responde cuenta como alerta. Reemplaza los párrafos que había (13 de diciembre de 2026).
- Un campo para el NIT y «Consultar el NIT». Para probar sin una empresa real hay cuatro NIT ficticios: limpia, recién creada, sin renovar y una que no está en el SECOP.
- El resultado dice el semáforo con su palabra, el límite de contratación y, regla por regla, el dato, la fuente y si hay que revisar. La primera fila es el requisito del SECOP («Cumple» o «No cumple»). Si no cumple, aparece «No se puede inscribir» y no hay botón.
- Si cumple, se pide un correo y se confirma antes de inscribir. La confirmación, como todas las de la plataforma, es una pieza azul clara de 12 px con el texto a la izquierda y los botones a la derecha.
- Abajo, «Estado de las inscripciones»: código, empresa, NIT, fecha, semáforo, límite y estado («Inscrito» o «Inscrito · revisar»), con enlace a la ficha.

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
- **Reparto**: porcentaje inicial, cambio, porcentaje vigente, aportes con destino y tope de cada rubro, con la parte del fondo en barra. Debajo, el cuadre del fondo (presupuesto, de uso libre, con destino y comprometido), la tabla de rubros (tope, comprometido, saldo, facturado, pagado, para pago, en revisión o retenido y uso del tope; compacta para caber sin deslizarse desde 1280 px, y en celular cada rubro es una ficha), y un acceso a «Reasignar entre rubros», que tiene el deslizador y el historial de repartos en su propia página.
- **Fondos en el tiempo**: las entradas y salidas en orden de fecha, con el total que va sumando; un aporte sin respaldo se ve en ámbar y «no suma aún». El detalle de cada movimiento vive en `/movimientos`.

### Movimientos del fondo (13 de diciembre de 2026)

- Módulo aparte, `/movimientos`, en el menú de la coordinadora, control interno, pagos y el operador. Arriba, la cuenta (entró con respaldo − salió = presupuesto del fondo) y tres pasos que explican qué es un movimiento.
- Formulario «Registrar» con dos pestañas: «Entra plata (aporte)» y «Sale plata (devolución o recorte)». Antes de confirmar muestra «Qué pasa si lo registras»: el fondo antes y después y los topes que cambian. Pide confirmación.
- Tabla con filtros (Todos, Entradas, Salidas, Sin respaldo) y buscador. La fila lleva al detalle (`/movimientos/[id]`): los datos, la traza, la verificación del respaldo (control interno) y, en las entradas, «De dónde salió la plata»: qué asignaciones se pagaron con ese aporte.

### Repartir el presupuesto entre rubros (13 de diciembre de 2026)

- Página propia, `/presupuesto/repartos` («Reasignar entre rubros»), como subsección de «Presupuesto» en el menú: va sangrada bajo su sección, con su ícono, y se marca sola cuando se está en ella (13 de diciembre de 2026). La ven la coordinadora, control interno, pagos y el operador.
- La coordinadora elige el rubro que cede y el que recibe y mueve un deslizador de medio punto en medio punto. La tabla «Cómo quedan los dos rubros» se actualiza al mover. Pide justificación y confirmación.
- Debajo, el historial de cambios con «Por revisar» o «Revisado» y quién lo revisó. Control interno marca la revisión.

### Cabecera de las tarjetas (13 de diciembre de 2026)

- Toda tarjeta con título lleva su cabecera en una banda propia (`.panel-cabeza`): el título, y debajo la descripción si la tiene, en la banda tenue de las tablas (`--banda`, más clara que el gris de la página para no confundirse con él), de borde a borde y con las esquinas de arriba de la tarjeta. Se separa del contenido por fondo, sin línea interna. En el celular la banda sigue el relleno menor de la tarjeta, y dentro de un modal llega hasta el botón de cerrar.

### Ayudas que comparten todas las pantallas (13 de diciembre de 2026)

- **Etiquetas** para clasificar (rubro, tipo de movimiento, tipo de actor, fuente): fichas de tono neutro o azul, sin punto. No son estados: el semáforo sigue siendo la única píldora con punto y con rojo, ámbar o verde.
- **Gráfica por rubro**: cada barra tiene un color con sentido y su leyenda con palabra. El gris de fondo es el tope; lo comprometido toma el color del estado del rubro (verde abierto, ámbar en alerta, rojo bloqueado o sobrecomprometido); encima van lo entregado con constancia, en turquesa, y lo girado, en azul. El detalle con las cifras abre al pasar el cursor o enfocar **la barra**, no la fila.
- **Avisos que evitan errores**: al cargar una factura cuyo número o CUFE ya existe, el contratista ve el aviso antes de enviar; tras cargar, el formulario queda vacío para que un segundo clic no la repita.
- **Expediente**: la etapa 3 se llama «Revisión automática» y cada etapa explica qué pasó en ella. Si la factura está retenida o en revisión, un aviso arriba dice por qué, alerta por alerta y de la que más pesa a la que menos: el nombre de la alerta con sus «+N puntos de riesgo», «Qué se encontró» (el dato) y «Qué falta» (lo que se necesita para resolverla, de `QUE_FALTA` en `lib/demo/explicar.ts`). Cierra con la suma: cada alerta suma puntos de riesgo de 0 al máximo, y desde el umbral la factura se retiene y solo sale con dos firmas.
- **Contratista**: sus facturas van en una tabla resumen (factura, ítem, valor, estado, en qué va, qué la frena) y la fila lleva al expediente con la traza.
- **Vista ciudadana**: el tablero público tiene salida visible al inicio y a «Cambiar de rol».
- **Accesibilidad (WCAG 2.2 AA)**: contraste de texto y de bordes de control (`--borde-control`), foco visible, objetivos de 24 px o más, rótulos en todos los campos, estados con palabra y no solo color, avisos con `role="status"` o `alert`, y sin desplazamiento horizontal a 375 px. Revisado con axe en veinte rutas a 1440 px y en las dieciséis principales a 375 px, sin infracciones. Queda por probar con un lector de pantalla real y con zoom del 200 %.
- **Migas de pan** sobre el título en todas las vistas menos la portada y `/activar`: «Inicio › Facturas › Expediente F08». Salen de la ruta y del menú del rol. El último tramo no es enlace y lleva `aria-current="page"`.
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
- En la lista de proveedores, arriba a la derecha, el semáforo en tres indicadores (Rojo, Ámbar, Verde) con cuántos proveedores hay en cada uno; al pasar el cursor o enfocarlos, un globo explica qué pone a un proveedor en ese color.
- Junto a ellos, el botón «Verificar un NIT real», que abre en un modal «Verificar un NIT real en fuentes oficiales»: consulta RUES y SECOP por medio de Croma y muestra, regla por regla, el dato, la fuente y si hay que revisar. Lo que una fuente no respondió sale como «Sin dato», nunca en verde. Los NIT de la demo (999…) no se consultan.

### Contratista

- Inscripción: NIT y correo para avisos. Nada más. Debajo, cada verificación con su fuente (RUES, DIAN, CIIU, SECOP), el semáforo con su palabra y el límite que le corresponde.
- Carga de factura: subir el XML o escribir el CUFE. Centinela llena el resto y muestra en el acto lo que dice la DIAN.
- Estado de cada factura, como una lista de pasos: cargada, verificada en la DIAN, precio y cupo, recibido en terreno, para pago, pagada. Si está retenida o en revisión, dice por qué.

### Entrega en terreno (revisor)

- Pantalla para celular: cantidad recibida, estado, foto y confirmar. **Conteo a ciegas** (13 de diciembre de 2026): el campo empieza vacío y lo facturado no se ve hasta que el revisor escribe lo que contó; antes solo ve la cantidad de la orden (la asignación), si la trae. Así su conteo no copia lo que dijo el proveedor. Si falta algo, pide observación y foto. Sin modo sin conexión en el MVP.
- **Acta con tres firmas** (13 de diciembre de 2026, como en el lienzo de Jean Pierre). La del revisor es su firma guardada y se aplica al confirmar. La del representante del proveedor en el sitio y la de quien recibe por la comunidad se ponen en pantalla: el nombre es obligatorio y el trazo se dibuja con el dedo o el mouse. Si la persona no puede dibujar, el nombre escrito vale como firma (así se puede firmar con teclado o lector de pantalla). El recuadro dice cuántas van («2 de 3») y el botón «Firmar y generar el acta» no se activa hasta tenerlas. El acta no se edita.
- Debajo, el historial de revisiones del revisor: una tabla de solo consulta con buscador, filtros por estado (Completa, En seguimiento, Con novedad) y la columna «Firmas · 3 de 3». La fila entera lleva a la página de la entrega (`/revisor/[id]`): lo que confirmó, las tres firmas, las fotos y qué pasó después con la factura. Las entregas que trae la hoja muestran firmas y fotos de ejemplo, y lo dicen.
- «Traer 3 entregas de ejemplo» es solo de la demo: simula que el contratista cargó tres facturas, para que haya entregas por confirmar. Lo dice al lado del botón.
- Un panel explica el reporte por WhatsApp para cuando no hay señal, marcado «En la hoja de ruta · aún no conectado».

### Tablero público

Ver [02-producto.md](02-producto.md). Va a pantalla completa, sin menú lateral: arriba, una franja marino con la marca y los enlaces a la portada, a la simulación y a entrar con un rol (o volver al trabajo, si ya hay uno). Gráficos antes que cifras sueltas, todos con sus datos al pasar el cursor (`components/graficos.tsx`):

- «Cómo va el fondo» y «En qué se gasta», los mismos gráficos del control del gasto.
- «Cómo va cada factura»: cuántas hay en cada estado, con la palabra, el conteo y el porcentaje (pagada en marino; para pago, en revisión y retenida con los colores del semáforo). La tira de un punto por factura se quitó el 13 de diciembre de 2026 porque confundía.
- «A quién se le asigna»: los proveedores en orden de monto asignado, en barras de un solo tono; los que pasan de siete se agrupan en «Otros». El semáforo del proveedor que no está en verde va con su palabra.
- «Facturas en el tiempo»: el valor facturado por día, en columnas apiladas por estado.
- Debajo, la tabla de contratos con su descarga en CSV, para quien quiera las cifras exactas.

## Guía de cada vista

Solo llevan guía las vistas que piden operaciones a mano o que cuestan explicar (13 de diciembre de 2026, a pedido del equipo): reasignar entre rubros, movimientos y su detalle, asignaciones y su detalle, el expediente de una factura, la inscripción, «Mis facturas» del contratista y las entregas del revisor (`CON_GUIA` en `lib/demo/guias.ts`). Los tableros, las listas, los historiales, el mapa, la simulación y la portada se leen solos y no la llevan.

La guía se abre **sola, en pantalla completa**, la primera vez que se entra a cada una de esas vistas con cada rol, y explica **solo esa vista**: no se navega de una vista a otra dentro de ella. Es un `<dialog>` modal que ocupa la ventana, con una franja marino arriba (la tricolor en su borde, «Guía de esta vista» y la × centrada en la franja), un dibujo grande de la vista a la izquierda (`components/ilustraciones.tsx`, esquemas planos con la paleta de la plataforma) y, a la derecha, el nombre de la vista y dos frases: «**En esta vista** puedes ver…» y «**Como <rol>**, puedes…» (o «**Sin entrar con un rol**, puedes…»), con el botón «Entendido, ir a la vista». Lo que dice de cada rol sigue la separación de funciones de `docs/03-logica-de-negocio.md` §7. Los detalles comparten la guía de su tipo (todas las facturas usan la de `/facturas/[id]`). Atrapa el foco y se cierra con Escape, con la × o con «Entendido». Se marca como vista al abrirse; «Guía de esta vista», en el botón «Demo», la vuelve a abrir, y «Ver de nuevo las guías» hace que vuelvan a salir todas. El dibujo es decorativo: el texto dice lo que muestra.

Ejemplo, en `/presupuesto/repartos` para la coordinadora: «En esta vista puedes ver… Como Coordinadora, puedes pasar puntos de un rubro a otro…» (el texto exacto está en `lib/demo/guias.ts`).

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

## Contratista y revisor (13 de diciembre de 2026)

- **Contratista, inscripción primero** (a partir de los wireframes del equipo, «Proveedor · 1 Vinculación»): «Inscripción» abre su menú y «Mis facturas» no muestra nada hasta que la empresa queda vinculada («Primero inscribe tu empresa»). La inscripción va en cuatro pasos: 1, el NIT y un correo, nada más; 2, lo que dicen el SECOP, el RUES y Centinela (semáforo, CIIU, matrícula, límite y alertas para revisar); si el NIT no aparece, «No se puede vincular» y cómo corregirlo, y si es de otra empresa, se avisa; 3, la persona declara que representa a la empresa y vincula su usuario; 4, listo, con el botón «Ir a mis facturas». El vínculo vive en el navegador, por corrida (`lib/demo/vinculo.ts`). Las licitaciones y la aceptación de órdenes de los wireframes no se construyen en el MVP.
- **Contratista, carga de facturas**: el formulario de carga va en un modal que abre el botón «Cargar factura», arriba a la derecha de «Mis facturas». Al cargar, el modal se cierra y la página dice con qué código quedó.
- **Revisor**: «Mis entregas» lista lo que espera confirmación en una tabla. «Confirmar en el celular» (o la fila) abre un modal con forma de celular: un marco de 390 px de ancho, como el de los wireframes, con isla arriba, botones laterales e indicador de inicio, La cantidad de la orden, si la asignación la trae, va en negrita en su propia franja; si no, la franja pide contar sin ver lo facturado. Al escribir el conteo se compara con lo facturado: si es menor, sale un aviso ámbar con cuánto falta y que la factura pasa a revisión; si es mayor, pide revisar el conteo (13 de diciembre de 2026). Lleva un carrusel: una entrega por pantalla, con la cantidad recibida, las tres firmas del acta y el botón de confirmar; «Anterior», «Siguiente» y los puntos pasan de una a otra. El historial de lo confirmado va en su propia página, `/revisor/historial`.

## Ajustes del 13 de diciembre de 2026 (segunda ronda)

- **Expediente de una factura**: el aviso del turno usa el ancho. A la izquierda, a quién le toca, qué hacer y la escala de puntos; a la derecha, las alertas en tarjetas («Qué se encontró» y «Qué falta»), con letra más grande.
- **Tablero público**: primero el presupuesto («En qué se gasta» y «A quién se le asigna») y luego las facturas («Cómo va cada factura» y «Facturas en el tiempo»).
- **Simulación**: lleva el mapa integrado, «Dónde va el gasto», con su tabla al lado: cada municipio se enciende cuando le llega una asignación o una factura de la línea de tiempo. Va antes de las cifras del presupuesto y de las facturas.
- **Pagos**: el pago ya no se registra desde la tabla de pendientes; la fila lleva a «Ver y pagar», al expediente, donde se confirma. Al registrarlo sale un aviso verde con ícono: cuánto se giró, a quién, que la factura quedó Pagada y que el tablero público ya lo muestra, con «Volver a lo pendiente».
- **Movimientos**: el registro va en un cajón lateral que abre el botón «Registrar movimiento», arriba a la derecha; no se muestra de entrada. Dentro van los datos, el efecto y los topes de todos los rubros, con los que cambian resaltados en tinte azul. Se cierra con la ×, con Escape o al pulsar fuera.
- **Reasignar entre rubros**: la tabla muestra todos los rubros para comparar, con el que cede y el que recibe resaltados y los demás «sin cambio». La justificación es una sola por cambio.
- **Portada**: el semáforo de las facturas ya no dice «Rojo», «Ámbar» ni «Verde»: dice «Riesgo alto», «Por revisar» y «Sin alertas», como el resto de la plataforma.
- **Celular**: los menús del encabezado (roles, emergencias, «Demo») abren justo debajo de su fila de botones, a todo el ancho de la pantalla, sin salirse por un lado y sin tapar el botón que los abrió. Los campos usan letra de 16 px en pantallas táctiles o angostas, para que Safari no amplíe la pantalla al enfocarlos; el zoom con los dedos sigue disponible (WCAG 1.4.4).
- **Celular (revisión en producción)**: el globo de ayuda del semáforo de proveedores se ancla a su fila y ya no hace que la página se desplace de lado. La caja «Firmas del acta», la firma aplicada y el recuadro para firmar tienen esquinas de caja (12 y 10 px), no de píldora.
- **Botón de cerrar**: la × de la guía, los modales y el cajón es el ícono «cerrar» en SVG, centrado en su círculo; el carácter «×» de la tipografía quedaba bajo.
- **Pendientes**: la primera columna se llama «Estado», no «Riesgo», porque muestra en qué va cada caso (frenado, por revisar o listo). Tiene su propia ayuda; en las facturas, el número de la ficha son los puntos de riesgo.
