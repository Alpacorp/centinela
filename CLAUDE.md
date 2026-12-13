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
- El motor de reglas son funciones puras en `lib/reglas/`, con pruebas en Vitest a partir de los casos (35 facturas y 19 asignaciones) y de las pruebas U1 a U8 de `docs/07-casos-de-prueba.md`. Ninguna regla se da por hecha sin su prueba.
- Ningún umbral va escrito en el código: todos salen de la tabla `parametros`.
- Usa aritmética exacta (enteros en centavos o decimales) para montos y porcentajes, y redondea la mitad hacia arriba.
- Las tablas de movimientos, decisiones y auditoría solo admiten inserciones.
- Las llamadas a Croma salen solo del servidor, con la llave en la variable de entorno `CROMA_API_KEY`. Toda respuesta pasa por la caché. Nunca escribas la llave en el código, en los registros ni en una respuesta.
- No pongas en el repositorio nombres ni NIT de empresas reales señaladas por una alerta, ni cédulas. El repositorio es público.
- Las alertas dicen «revisar», nunca «fraude» ni «corrupción».

## Estilo de la interfaz

Usa estas restricciones en cada pantalla. No son sugerencias.

- Estética de libro contable y periodismo de datos: papel `#F5F2EA`, superficies `#FFFFFF`, tinta `#1C1B19`, texto secundario `#5B5850`, líneas `#D9D4C7` de 1 px, acento `#1F4E79` solo para acciones y enlaces.
- Semáforo: rojo `#A4282B` sobre `#F6DCDC`, ámbar `#8A5700` sobre `#FBEBC8`, verde `#2E6B3F` sobre `#DCEFE1`. Siempre con su palabra (Retenida, En revisión, Para pago, Bloqueada, Aprobada), nunca solo el color.
- IBM Plex Sans para texto. IBM Plex Mono con números tabulares para cifras, NIT, CUFE y códigos.
- Esquinas de 2 px. Sin degradados, sin vidrio, sin sombras salvo en diálogos. Sin Inter, sin emojis, sin íconos decorativos, sin textos de relleno.
- Los datos tabulares van en tablas densas, no en tarjetas. Pesos colombianos con punto de miles, alineados a la derecha.
- Animación solo para cambios de estado, de 150 ms o menos, y respetando el movimiento reducido.
- La pantalla de inicio de cada rol es «Lo que tienes pendiente hoy», ordenada por riesgo.

## Lo que no se construye en el MVP

- Integración con SIIF: los pagos se registran a mano o por CSV.
- Lectura de facturas en PDF: se carga el XML o el CUFE.
- Mapa, salvo que sobre tiempo.

## Next.js

Este proyecto usa Next.js 16. Antes de escribir código de Next.js, lee [AGENTS.md](AGENTS.md) y la guía que indica en `node_modules/next/dist/docs/`.
