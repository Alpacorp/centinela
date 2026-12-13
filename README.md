# Centinela

Centinela revisa cada peso del fondo de una emergencia antes de que se pague. Valida al proveedor, controla el tope de cada rubro y revisa cada factura contra los registros oficiales del Estado: DIAN, RUES y SECOP, consultados a través de Croma.

Es el proyecto del equipo para el **reto 03 Reconstrucción** (PNUD y ClickHouse) del Hackathon GovTech, 12 y 13 de diciembre de 2026.

> Frase del producto: **«Centinela llega antes que la Contraloría: frena el pago en vez de investigarlo un año después».**

## Cómo correrlo

```bash
npm install
npm test        # motor de reglas contra los casos de la hoja, bordes, guardas y el cliente de Croma sin red
npm run test:mutacion   # Stryker: cambia las reglas una por una y exige que alguna prueba falle (mínimo 85 %)
CROMA_API_KEY=... CROMA_NIT_PRUEBA=... npm run test:croma   # contra Croma real, con el NIT de una entidad pública; gasta unos 14 créditos
npm run dev     # aplicación en http://localhost:3000
```

### Guardar las decisiones en Supabase

Sin configurar nada, la demo guarda en el navegador. Para guardar en Supabase:

1. Crea un proyecto en Supabase y, en el editor SQL, corre `supabase/migrations/20261212000000_decisiones.sql`.
2. Copia `.env.example` como `.env.local` y pon `SUPABASE_URL` y `SUPABASE_SECRET_KEY` (Project Settings → API). En Vercel van en las variables de entorno del proyecto.
3. Reinicia `npm run dev`. La barra de arriba dice «Guardado en Supabase».

Para revisar la bitácora, en el editor SQL: `select * from verificar_auditoria();` (vacío quiere decir que la cadena está intacta).

| Carpeta | Qué tiene |
|---|---|
| `docs/` | La fuente de verdad: reglas, casos, arquitectura y diseño. Si el código y un documento no coinciden, se corrige uno de los dos en el mismo commit |
| `lib/reglas/` | El motor de reglas: funciones puras, sin base de datos ni red |
| `lib/demo/` | Estado de la demo: usuarios, eventos y su reconstrucción con el motor |
| `lib/db/` y `app/api/decisiones/` | Guardado en Supabase desde el servidor, que vuelve a aplicar las reglas |
| `supabase/migrations/` | Tablas `decisiones` y `auditoria`: solo inserciones, cadena SHA-256 y RLS |
| `tests/` | Pruebas en Vitest. `tests/fixtures/` sale de la hoja con `herramientas/extraer_fixtures.py` |
| `datos/centinela_datos_demo.xlsx` | La hoja con los datos de demo y el resultado esperado de cada caso (todos los NIT son ficticios) |
| `herramientas/` | El generador de la hoja y el extractor de casos (Python: `pip install -r herramientas/requirements.txt`) |

Para volver a sacar los casos después de cambiar la hoja:

```bash
python3 -I herramientas/extraer_fixtures.py datos/centinela_datos_demo.xlsx tests/fixtures
```

## Orden de lectura

| Archivo | Qué responde | Para quién |
|---|---|---|
| [CLAUDE.md](CLAUDE.md) | Instrucciones para el asistente de código. | Claude Code y cualquier IA del equipo |
| [docs/01-contexto.md](docs/01-contexto.md) | El reto, el problema, las cifras del sismo, las normas y lo que ya existe. | Todo el equipo, y el pitch |
| [docs/02-producto.md](docs/02-producto.md) | Actores, módulos, flujo de una emergencia, quién opera la herramienta y otros usos. | Producto y diseño |
| [docs/03-logica-de-negocio.md](docs/03-logica-de-negocio.md) | Todas las reglas: proveedor, asignación, factura, puntaje y estados. | Backend |
| [docs/04-datos-y-croma.md](docs/04-datos-y-croma.md) | Croma como puente con las fuentes del Estado: endpoints, costos, hallazgos y límites. | Datos e integración |
| [docs/05-arquitectura.md](docs/05-arquitectura.md) | Stack, componentes, modelo de datos, seguridad y registro de auditoría. | Backend y despliegue |
| [docs/06-diseno.md](docs/06-diseno.md) | Dirección visual, pantallas por rol, bandeja de alertas y recorrido guiado. | Interfaz |
| [docs/07-casos-de-prueba.md](docs/07-casos-de-prueba.md) | La hoja `centinela_datos_demo.xlsx`: datos de demo y resultado esperado de cada caso. | Pruebas |
| [docs/08-demo-y-entrega.md](docs/08-demo-y-entrega.md) | Cómo entra el jurado, guion del video y lista de entrega. | Pitch y producto |
| [docs/09-decisiones-y-pendientes.md](docs/09-decisiones-y-pendientes.md) | Decisiones tomadas, por qué y preguntas abiertas. | Todo el equipo |
| [docs/10-plan-de-trabajo.md](docs/10-plan-de-trabajo.md) | Plan consolidado con el Miro: decisiones congeladas, roles, bloques por hora y lista de requisitos. | Todo el equipo, al arrancar |
| [docs/00-reto-oficial.md](docs/00-reto-oficial.md) | El texto oficial del reto. | Todo el equipo |

## Marcas de terceros

Los logos de `public/aliados/` (GovTech Summit, ClickHouse, Croma y Universidad del Rosario) son de sus dueños y se usan solo para señalar el evento y el reto. Las entidades del Estado que se consultan aparecen con su nombre, sin logo: no avalan esta herramienta.

El mapa de la emergencia usa teselas de © OpenStreetMap (ODbL), pedidas desde el navegador, y la biblioteca Leaflet (BSD-2).

Las fotos de `public/evidencias/` son de dominio público o CC0, tomadas de Wikimedia Commons, y solo ilustran cómo se vería la evidencia de una entrega. Autores y enlaces en [public/evidencias/CREDITOS.md](public/evidencias/CREDITOS.md).

## Reglas del evento que condicionan el repositorio

- No se puede llegar con código hecho, solo con la idea. El jurado evalúa lo construido en el evento. Antes de subir esta carpeta, confirmen con la organización que la investigación y los documentos previos están permitidos. Ver [docs/09-decisiones-y-pendientes.md](docs/09-decisiones-y-pendientes.md).
- El código debe ser público durante el evento. Por eso aquí no hay llaves, cédulas ni nombres de empresas reales señaladas por una alerta.
- Entrega: antes del domingo 13 de diciembre a las 13:00. Obligatorios: video de máximo 2 minutos y link del producto.
- La propiedad intelectual queda en manos del equipo.

## Estado al 12 de diciembre de 2026

| Pieza | Estado |
|---|---|
| Reglas de negocio | Especificadas y probadas en la hoja: 35 de 35 facturas y las 19 asignaciones dan el resultado esperado |
| Consultas a Croma | Probadas en vivo: SECOP, RUES, Procuraduría, SIGEP, DIAN (factura electrónica) y SIDN (normas) |
| Normas de emergencia | Verificadas en el texto oficial (Ley 80, Ley 1523, resoluciones DIAN) |
| Código de la aplicación | Motor de reglas en `lib/reglas/`, pantallas por rol y decisiones guardadas como eventos en Supabase (o en el navegador si no está configurado), con 121 pruebas en verde (12 de diciembre). Croma, carga de XML y foto en terreno: pendientes |
