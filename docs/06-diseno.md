# 06 · Diseño

Centinela controla dinero público, y su estética sale del libro contable, el documento oficial y el periodismo de datos: papel, tinta, tablas densas y cifras alineadas. El color se reserva para lo que significa algo: el semáforo y las acciones.

## Por qué importa

Una interfaz se ve «hecha con IA» cuando todo queda con los valores por defecto. El jurado verá 9 equipos con la misma idea, así que verse distinto y serio suma en Ejecución. Las señales que hay que evitar:

- degradados morados o azul eléctrico, y fondos con brillos;
- la fuente Inter en todo;
- tarjetas muy redondeadas con sombra suave y efecto de vidrio;
- íconos genéricos, emojis en los títulos y textos como «¡Bienvenido! 🚀»;
- animaciones de aparición en cada elemento;
- tablas convertidas en tarjetas, y mucho espacio vacío.

## Valores

| Decisión | Valor |
|---|---|
| Fondo | Blanco `#FFFFFF`. Bandas de tinta para la barra superior y el titular; banda gris `#F1F3F6` en los encabezados de tabla |
| Texto | Tinta `#0B0D10`. Secundario `#4A5261` |
| Líneas | `#D3D8E0`, de 1 px. Bordes en vez de sombras |
| Acento | Cobalto `#1D3FE0` (`#142CA8` al pasar el cursor), solo para acciones y enlaces |
| Señal | Amarillo `#FFD400`, solo sobre tinta: la sección activa del menú y la frase del titular. No es un estado |
| Rojo | Texto `#C8102E` sobre `#FFE1E4` |
| Ámbar | Texto `#8A5000` sobre `#FFE7A3` |
| Verde | Texto `#086B35` sobre `#D5F2DF` |
| Tipografía | Archivo para todo el texto: condensada y pesada en titulares y en la cifra protagonista, de ancho normal en el cuerpo. Spline Sans Mono para cifras, NIT, CUFE y códigos, con números tabulares y cero sin barra |
| Formas | Esquinas de 2 px. Sin degradados, sin vidrio, sin sombras salvo en los diálogos |
| Espaciado | Múltiplos de 4 px. La pantalla puede ser densa, como una hoja de trabajo |
| Cifras | Pesos con punto de miles (COP 1.250.000), alineadas a la derecha |
| Movimiento | Solo para cambios de estado, en 150 ms o menos. Se respeta el movimiento reducido |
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

- Una línea sobre qué es Centinela.
- El caso del día como titular: la factura repetida que el motor retuvo («COP 34.000.000 que no se pagaron dos veces»), con los dos renglones del libro y un enlace que abre su expediente como control interno. Si ya no hay una repetida retenida, el titular es el total retenido.
- Botón «Simular la emergencia»: abre la simulación (ver abajo), que termina en la elección de rol.
- Entradas por rol, como índice numerado: «Entrar como coordinadora», «como contratista», «como revisor», «como control interno», «como pagos» y «Ver tablero público». Un clic y el jurado está adentro, sin contraseña.
- «Cómo probarlo en dos minutos», en 4 pasos.
- «Reiniciar la demo».

### Simulación de la emergencia

Para que un evaluador entienda el caso antes de entrar. Repasa en unos veinte segundos los datos de la hoja en orden de fecha, desde el sismo: la plata que entra y sale del fondo, cada asignación y cada factura, con el resultado que dio el motor (Para pago, En revisión, Retenida, Aprobada, Bloqueada). Arriba suben la cifra retenida y la línea contable. Se puede pausar, saltar al final y repetir; con movimiento reducido muestra de una vez el final. Al terminar ofrece la entrada por rol, con lo que cada rol tiene pendiente hoy. No guarda ni decide nada.

### Inicio de cada rol: «Lo que tienes pendiente hoy»

Es una lista ordenada por riesgo: primero lo rojo, luego lo ámbar. Cada fila muestra:

- el objeto (factura, proveedor o asignación);
- el monto, en mono y alineado a la derecha;
- el semáforo, con su palabra;
- la razón en una línea («sobreprecio de 45 % +43»);
- una sola acción principal.

Una bandeja vacía dice «Nada pendiente» y muestra lo último que se resolvió.

### Control del gasto

Tablero interno para coordinadora, control interno y pagos, con la estructura del lienzo de wireframes del equipo. Arriba, una sola cifra protagonista con su frase («COP 350,75 M retenidos antes de pagarse») y, debajo, una línea contable: disponible − comprometido = saldo por asignar, y al margen lo entregado con constancia y lo girado. Luego, una barra por rubro, todas en la misma escala (comprometido en tinta, girado en acento, entregado como línea fina y una marca vertical en el tope), con el estado del rubro en palabra, las alertas abiertas y la tabla de trazabilidad de cada gasto con sus soportes (asignación, entrega, DIAN), con filtros y búsqueda por NIT, factura o CUFE.

### Aspecto de libro contable

Las secciones no van en cajas: las abre una regla de tinta y un título en versalitas. Las tablas solo llevan reglas horizontales, con los renglones numerados. El semáforo es una pestaña con regla de color a la izquierda y su palabra, y la fila en ámbar o en rojo lleva esa regla en el margen. El expediente muestra el estado como un sello. Cada página abre con su folio (sección, fecha de corte y corrida) y los cuadros citan su fuente al pie.

### Detalle de una alerta

| Zona | Contenido |
|---|---|
| Arriba | Semáforo, puntaje y estado |
| Por qué | Cada regla que se disparó, con su dato y su fuente: «Precio unitario COP 17.400, referencia COP 12.000 (+45 %)» |
| Evidencia | Factura en la DIAN (existe, emisor, total, eventos), entrega en terreno y asignación |
| Acciones | Aprobar con nota, pedir soporte o nota crédito, rechazar. Liberar una factura en rojo pide una segunda firma |
| Historial | Quién hizo qué y cuándo. No se puede editar |

### Rubros

Es una tabla, no tarjetas. Columnas: tope, comprometido, saldo, facturado, para pago, en revisión o retenido, uso del tope y estado. La barra de uso cambia a rojo al llegar al tope.

### Presupuesto y fuentes

- Tabla de movimientos: fecha, tipo, monto, actor, registro, respaldo verificado y destino. Un aporte sin respaldo se ve en ámbar y no suma.
- Por cada aporte: cuánto cuenta, cuánto se ha asignado con él, su saldo y la lista de asignaciones que financió. Responde «de dónde salió la plata».

### Asignación

- Formulario corto: rubro, proveedor, monto, municipio y fuente. La fuente viene propuesta por orden de llegada y se puede cambiar.
- Debajo, las cinco revisiones en orden (tope, Reporte 054, límite del proveedor, fuente y semáforo), cada una con su dato: «Cabe: quedan COP 10.000.000 en el rubro. La paga M01».
- La decisión con su palabra: Aprobada, En revisión o Bloqueada.

### Proveedor

- Ficha con el semáforo, cada alerta y el dato que la explica.
- Fuente y fecha de cada dato («RUES, consultado el 12 dic 2026»).
- Botón «Refrescar», con su costo en créditos.

### Contratista

- Inscripción: NIT y correo para avisos. Nada más. Debajo, cada verificación con su fuente (RUES, DIAN, CIIU, SECOP), el semáforo con su palabra y el límite que le corresponde.
- Carga de factura: subir el XML o escribir el CUFE. Centinela llena el resto y muestra en el acto lo que dice la DIAN.
- Estado de cada factura, como una lista de pasos: cargada, verificada en la DIAN, precio y cupo, recibido en terreno, para pago, pagada. Si está retenida o en revisión, dice por qué.

### Entrega en terreno (revisor)

- Pantalla para celular: cantidad recibida (ya viene la esperada), estado, foto y confirmar. Si falta algo, pide observación y foto. Sin modo sin conexión en el MVP.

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
- Fuentes: Archivo y Spline Sans Mono en Google Fonts.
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
