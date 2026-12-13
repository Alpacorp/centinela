# Instrucciones para el asistente de código

Vas a construir **Centinela**, una herramienta que revisa el gasto del fondo de una emergencia antes de pagarlo. Es para el reto 03 Reconstrucción (PNUD y ClickHouse) del Hackathon GovTech, 12 y 13 de diciembre de 2026. Hay 24 horas, y la entrega es un link y un video de máximo 2 minutos (el guion dura 90 segundos).

## Fuente de verdad

La carpeta `docs/` manda. Antes de cambiar una regla, una pantalla o una tabla, lee el archivo que la define:

- Reglas y estados → `docs/03-logica-de-negocio.md`
- Casos que deben pasar → `docs/07-casos-de-prueba.md`
- Croma y sus límites → `docs/04-datos-y-croma.md`
- Stack, tablas y seguridad → `docs/05-arquitectura.md`
- Estilo y pantallas → `docs/06-diseno.md`

Si el código y un documento no coinciden, avisa y propón cuál corregir. No cambies una regla en silencio.

## Reglas de trabajo

- Responde y escribe la interfaz en español de Colombia.
- El motor de reglas son funciones puras en `lib/reglas/`, con pruebas en Vitest a partir de los casos (35 facturas y 19 asignaciones) y de las pruebas U1 a U8 de `docs/07-casos-de-prueba.md`. Ninguna regla se da por hecha sin su prueba. `npm run test:mutacion` (Stryker) debe quedar por encima de 85 %: una regla que se puede quitar sin que falle una prueba no está probada.
- Ningún umbral va escrito en el código: todos salen de la tabla `parametros`.
- Usa aritmética exacta (enteros en centavos o decimales) para montos y porcentajes, y redondea la mitad hacia arriba.
- Las tablas de movimientos, decisiones y auditoría solo admiten inserciones.
- Las llamadas a Croma salen solo del servidor (`lib/croma/servidor.ts` es el único archivo que lee la llave), con la llave en la variable de entorno `CROMA_API_KEY`. Toda respuesta pasa por la caché y descuenta de un tope de créditos. Nunca escribas la llave en el código, en los registros ni en una respuesta.
- No pongas en el repositorio nombres ni NIT de empresas reales señaladas por una alerta, ni cédulas. El repositorio es público.
- Las alertas dicen «revisar», nunca «fraude» ni «corrupción».
- Un proveedor solo se inscribe si ya está registrado en el SECOP. Lo que una fuente no responde cuenta como alerta, nunca como «bien».

## Estilo de la interfaz

Usa estas restricciones en cada pantalla. No son sugerencias.

- Aspecto de plataforma institucional: encabezado fijo en marino `#0A2240` con un filo tricolor, menú lateral del rol y tarjetas blancas `#FFFFFF` sobre fondo gris claro `#F3F5F8`. Tinta `#0B0D10`, texto secundario `#4A5261`, líneas `#DDE2EA` de 1 px, acento azul institucional `#0B55B8` solo para acciones, enlaces y la sección activa del menú. El amarillo `#FFD100` es la señal sobre marino (frase del titular), nunca un estado. Sin tonos morados.
- Semáforo: rojo `#C8102E` sobre `#FFE1E4`, ámbar `#8A5000` sobre `#FFE7A3`, verde `#086B35` sobre `#D5F2DF`. Píldora con punto y siempre con su palabra (Retenida, En revisión, Para pago, Bloqueada, Aprobada), nunca solo el color.
- Montserrat para el texto: seminegra (peso 650) en titulares y en la cifra protagonista, normal en el cuerpo; la negrita del cuerpo es 600, nunca más pesada. Spline Sans Mono con números tabulares para cifras, NIT, CUFE y códigos.
- Esquinas de 8 px en tarjetas y tablas y de 6 px en controles; sombra leve solo en tarjetas y tablas. Sin degradados, sin vidrio, sin Inter, sin emojis, sin textos de relleno. Íconos de línea solo donde nombran algo (menú, buscador, orden, flecha de acción).
- Los datos tabulares van en tablas dentro de una tarjeta, no en mosaicos de tarjetas: encabezado en banda, códigos como fichas, orden y paginación con `TablaDatos` (`components/tabla.tsx`) en las listas largas. Pesos colombianos con punto de miles, alineados a la derecha.
- La marca es el escudo de `components/iconos.tsx` (original; no copia el escudo nacional ni el de ninguna entidad).
- Las etiquetas que clasifican (rubro, tipo, fuente) son fichas neutras o azules, sin punto: no se confunden con el semáforo. En la gráfica por rubro, lo comprometido toma el color del estado del rubro, lo entregado con constancia va en turquesa y lo girado en azul.
- Toda vista menos la portada lleva migas de pan (`Pagina` las pone solas). Un término que un recién llegado no conoce lleva `Ayuda` con el texto de `lib/demo/glosario.ts`. Un NIT, un CUFE o un número de factura lleva `Copiable` (`components/copiar.tsx`). Una fila con detalle es clicable entera y conserva su enlace «Ver detalle».
- Accesibilidad WCAG 2.2 AA: bordes de control con `--borde-control`, foco visible, objetivos de 24 px o más, y nada que se entienda solo por el color.
- Animación solo para cambios de estado, de 150 ms o menos, y respetando el movimiento reducido. Dos excepciones: el indicador de carga de la simulación y el pulso del distintivo «Emergencia activa».
- El encabezado dice siempre en qué emergencia se está (`DistintivoEmergencia`, con enlace al mapa), y el menú de todos los roles abre con el grupo «Emergencia activa»: simulación del sismo y mapa.
- La pantalla de inicio de cada rol es «Lo que tienes pendiente hoy», ordenada por riesgo.
- El mapa (`/mapa`, Leaflet con teselas de OpenStreetMap) lleva siempre su tabla con los mismos datos.

## Lo que no se construye en el MVP

- Integración con SIIF: los pagos se registran a mano o por CSV.
- Lectura de facturas en PDF: se carga el XML o el CUFE.

## Next.js

Este proyecto usa Next.js 16. Antes de escribir código de Next.js, lee [AGENTS.md](AGENTS.md) y la guía que indica en `node_modules/next/dist/docs/`.
