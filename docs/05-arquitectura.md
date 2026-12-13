# 05 · Arquitectura

Una sola aplicación Next.js en Vercel. Las reglas son funciones puras con pruebas, las consultas a Croma salen solo del servidor y todo cambio queda en un registro que no se borra.

## Stack

| Pieza | Elección | Por qué |
|---|---|---|
| Aplicación | Next.js (App Router) con TypeScript | Interfaz y API en el mismo proyecto. Las llamadas a Croma van en rutas del servidor |
| Despliegue | Vercel, desde la primera hora | Link público para el jurado en todo momento |
| Base de datos | Supabase: Postgres, autenticación y almacenamiento | Una sola cuenta para datos, usuarios, XML de facturas y fotos de entrega |
| Analítica (opcional) | ClickHouse | Patrocina el reto. Útil para el tablero y las alertas si sobra tiempo. No es obligatorio |
| Correo | Resend | Avisos de alertas asignadas y pagos retenidos |
| Interfaz | Tailwind, con los valores de [06-diseno.md](06-diseno.md). shadcn/ui solo si se cambian sus colores, fuentes y radios en la primera hora | |
| Pruebas | Vitest | Los 35 casos de factura y 19 de asignación de la hoja como pruebas de las reglas |

## Componentes

```mermaid
flowchart TB
    subgraph Navegador
        UI[Pantallas por rol<br/>bandeja de alertas]
        PUB[Tablero público]
    end
    subgraph Vercel["Next.js en Vercel"]
        API[Rutas del servidor<br/>/api/...]
        REG[Motor de reglas<br/>funciones puras]
        CRO[Cliente de Croma<br/>con caché]
    end
    subgraph Supabase
        DB[(Postgres)]
        ST[(Almacenamiento<br/>XML y fotos)]
        AU[Autenticación]
    end
    UI --> API
    PUB --> API
    API --> REG
    API --> CRO
    CRO --> CROMA[api.croma.run]
    API --> DB
    API --> ST
    UI --> AU
    API --> MAIL[Resend]
    DB -. opcional .-> CH[(ClickHouse)]
```

- **El motor de reglas no conoce la base de datos.** Recibe datos y parámetros y devuelve alertas, puntaje, semáforo y la explicación. Así se prueba con los casos de la hoja.
- **El adaptador de fuentes** tiene dos modos detrás de la misma interfaz: simulado (por defecto, con los datos de la hoja, como pide el reto) y Croma en vivo. Ver D4 en [10-plan-de-trabajo.md](10-plan-de-trabajo.md).
- **El cliente de Croma** (`lib/croma/`) es un módulo sin Next ni variables de entorno: recibe la llave, la caché y `fetch`, así que se prueba sin red. Busca en caché; si no hay, revisa el tope de créditos, llama a Croma, guarda la respuesta y la devuelve con su fecha. Para trabajos en cola, consulta `/jobs/<id>` hasta que terminan. Si una fuente no responde, lo recuerda dos minutos para no hacer esperar otra vez a quien consulta lo mismo. `proveedor.ts` convierte las respuestas de RUES y SECOP en los datos que piden las reglas y usa la misma función del motor para las alertas; `servidor.ts` es el único archivo que lee la llave. La ruta `POST /api/croma/proveedor` verifica un NIT.
- **Caché de Croma, hoy:** en memoria, por instancia del servidor, con un tope de créditos por instancia (`CROMA_TOPE_CREDITOS`, 240 por defecto). Falta pasarla a la tabla `cache_croma` para que sobreviva a un reinicio; la interfaz `CacheCroma` ya lo permite sin tocar el cliente.
- **La llave de Croma** es la variable de entorno `CROMA_API_KEY`, configurada en Vercel. Nunca se escribe en el repositorio.

### Dónde entra la IA

El reto pide que la IA extraiga los datos de las facturas. El XML ya trae NIT, CUFE, cantidades y valores, y esos se leen sin IA. Claude entra en dos sitios, siempre desde el servidor:

1. **Ítem de referencia.** Cuando la línea del XML no trae un código que coincida con R01, R02…, Claude sugiere el ítem de la lista a partir de la descripción («colchoneta espuma 1,90 m» → R03). Una persona lo confirma antes de calcular el puntaje.
2. **Resumen del expediente.** En cada alerta, Claude resume en dos líneas qué reglas se dispararon y con qué datos, a partir de la explicación que ya da el motor de reglas.

La IA nunca decide ni cambia un puntaje: el motor de reglas es determinista y sus pruebas no dependen de ella. Si Claude no responde, la persona elige el ítem de la lista y el expediente muestra la explicación del motor.

Cómo quedó construido (13 de diciembre de 2026):

- **Un solo archivo llama a Claude:** `lib/ia/servidor.ts`, con el modelo `claude-opus-5-5`, esfuerzo bajo y respaldo del lado del servidor si un filtro rechaza la respuesta. La llave es `ANTHROPIC_API_KEY`, solo en el servidor; sin ella las rutas responden 503 y la demo sigue igual.
- **Caché y tope:** cada respuesta queda en una caché en memoria y descuenta de un tope de llamadas por instancia (`IA_TOPE_LLAMADAS`, 200 por defecto).
- **Rutas:** `POST /api/ia/item` (descripción y rubro) y `POST /api/ia/resumen` (estado, puntaje, explicación y alertas). El ítem solo puede ser uno de la lista del rubro; lo que no esté en la lista se descarta.
- **Sin datos de empresas:** el resumen recibe solo lo que calculó el motor, con el nombre del proveedor tapado, sin NIT ni CUFE. Un resumen que diga «fraude» o «corrupción» se descarta.
- **A pedido:** el resumen se pide con el botón «Resumir con IA», no en cada visita, para no gastar llamadas.
- Las pruebas cubren el texto que se le pide a Claude y la validación de lo que responde (`tests/ia.test.ts`); ninguna llama a la API.

## Modelo de datos

```mermaid
erDiagram
    EMERGENCIA ||--o{ MOVIMIENTO : tiene
    EMERGENCIA ||--o{ RUBRO : reparte
    EMERGENCIA ||--o{ PARAMETRO : configura
    EMERGENCIA ||--o{ CAMBIO_PORCENTAJE : registra
    MOVIMIENTO ||--o{ ASIGNACION : financia
    MUNICIPIO ||--o{ ASIGNACION : ubica
    PRECIO_REFERENCIA ||--o{ FACTURA : compara
    PROVEEDOR ||--o{ VALIDACION : tiene
    RUBRO ||--o{ ASIGNACION : recibe
    PROVEEDOR ||--o{ ASIGNACION : recibe
    ASIGNACION ||--o{ ENTREGA : se_confirma_con
    ASIGNACION ||--o{ FACTURA : se_cobra_con
    FACTURA ||--o{ ALERTA : levanta
    FACTURA ||--o| PAGO : se_paga_con
    ALERTA ||--o{ DECISION : se_resuelve_con
```

| Tabla | Campos clave | Notas |
|---|---|---|
| `emergencias` | id, nombre, fecha, estado | Una por evento |
| `usuarios` | nombre, correo, rol (coordinadora, operador, contratista, revisor, control interno, pagos, público), NIT si es contratista, municipio si es revisor | Usuarios de demo, uno por botón de la portada. El rol decide qué puede hacer (RLS y separación de funciones) |
| `movimientos` | emergencia, fecha, tipo (entrada o salida), monto, motivo, actor, tipo de actor (público, cooperación o privado), registro (obligatorio o voluntario), respaldo verificado, destino (libre o un rubro), descuenta de (para salidas) | Solo se agregan filas. El saldo de cada aporte se calcula |
| `rubros` | emergencia, nombre, porcentaje inicial | Los porcentajes suman 100 % |
| `cambios_porcentaje` | emergencia, fecha, rubro que cede, rubro que recibe, puntos, justificación, aplicado_por, revisado_por, estado de la revisión | Solo se agregan filas. Aplica con una firma y se revisa después |
| `parametros` | emergencia, clave, valor, propuesto_por, firmado_por | Un cambio exige dos firmas |
| `proveedores` | nit, razón social, actividad CIIU, fecha de inscripción en Centinela, zona afectada, cuenta registrada | El límite se calcula con la inscripción y la zona |
| `validaciones` | proveedor, fecha, fuente, respuesta normalizada (matrícula, último año renovado, contratos previos, sanciones, representante es servidor, ingresos, RUT activo, beneficiarios finales), alertas, semáforo | Historial. La última manda |
| `asignaciones` | rubro, proveedor, monto, fecha, municipio, fuente (movimiento que la paga), ítem, cantidad y precio unitario (opcionales), resultado de cada revisión (tope, Reporte 054, límite, fuente), semáforo del proveedor en esa fecha, por qué, decisión | Bloqueada, En revisión, Aprobada o Rechazada. Solo Aprobada y En revisión reservan cupo. Control interno decide las que están En revisión: Aprobada conserva el cupo, Rechazada lo libera |
| `entregas` | asignación, cantidad recibida, foto, quién, cuándo, firmas del acta (nombre y trazo del representante del proveedor y de quien recibe; la del revisor es el autor del evento) | El trazo es un camino SVG de puntos, de máximo 4.000 caracteres: el esquema rechaza cualquier otro texto |
| `facturas` | asignación, proveedor, rubro, número, CUFE, fecha, ítem, cantidad, precio unitario, valor, municipio de entrega, entidad que compra, recibido, cantidad recibida, estado, vía urgente (activada por, justificación, revisada por, resultado) | Un solo ítem por factura. El XML va al almacenamiento. Estados: Cargada, En revisión, Retenida, Para pago, Pagada, Pagada con observación y Rechazada |
| `municipios` | código DIVIPOLA, nombre, departamento, en el Reporte 054 | La muestra de la demo es simulada |
| `precios_referencia` | código, ítem, unidad, rubro, precio (mediana de SECOP II), número de contratos, actividades CIIU que corresponden, fuente del precio | Base del sobreprecio y de «actividad no corresponde» |
| `alertas` | factura o proveedor, tipo, puntos, explicación, estado | |
| `decisiones` | corrida, posición, objeto (factura o asignación), id del objeto, acción, nota, quién, cuándo, evento completo (JSON) | Cada acción de la demo es un evento: aprobar, pedir soporte, rechazar, liberar (firma 1 y 2), activar o revisar la vía urgente, pagar, asignar, decidir una asignación, cargar factura y confirmar entrega. Solo se agregan filas; el estado se reconstruye pasando los eventos, en orden, por el motor de reglas. El servidor vuelve a aplicar las reglas antes de guardar. Una corrida por navegador; «Reiniciar la demo» abre otra sin borrar nada |
| `pagos` | factura, fecha, monto, cuenta | En el MVP, manual o por CSV |
| `cache_croma` | clave, respuesta, as_of, consultado_en, créditos | |
| `auditoria` | tabla, id, acción, antes, después, quién, cuándo, hash anterior, hash | Solo se agregan filas. Registro encadenado con SHA-256 (D12): cambiar una fila rompe la cadena. La llena un disparador al insertar en `decisiones`; `verificar_auditoria()` recorre la cadena y devuelve las filas que no cuadran |

Los saldos no se guardan: se calculan. Tope, comprometido, facturado, para pago y retenido salen de los movimientos, las asignaciones y las facturas.

Eventos de la demo (13 de diciembre de 2026). Además de las acciones sobre facturas y asignaciones, el libro de eventos (`lib/demo/eventos.ts`) admite: `registrar_movimiento`, `verificar_respaldo`, `repartir` (cambio de porcentaje), `revisar_reparto` y `confirmar_entrega` con las firmas del acta. El servidor (`/api/decisiones`) vuelve a aplicar las mismas reglas antes de guardar. La tabla `decisiones` de Supabase solo admitía los objetos `factura` y `asignacion`: la migración `supabase/migrations/20261213000000_decisiones_presupuesto.sql` agrega `movimiento` y `reparto`. Hay que aplicarla antes de conectar Supabase; en modo local no hace falta.

Inscripción de proveedores (13 de diciembre de 2026). El evento `inscribir_proveedor` lleva la foto de los datos con que se validó la empresa (NIT, razón social, matrícula, renovación, contratos, sanciones, ingresos, `enSecop`, de dónde salieron y qué quedó sin dato). El padrón es la semilla más los inscritos (`padronDe`), y el motor los trata igual. El objeto de la decisión es `proveedor`; la migración `20261213000000_decisiones_presupuesto.sql` ya lo admite. Límite conocido de la demo: la foto la arma el navegador a partir de `/api/croma/proveedor`. En producción el servidor debe repetir la consulta antes de guardar la inscripción, para no confiar en lo que manda el cliente.

Mapa (13 de diciembre de 2026). `/mapa` usa `leaflet` (dependencia nueva) con teselas de OpenStreetMap, que se piden desde el navegador y llevan su atribución. Las coordenadas de las cabeceras y el epicentro ilustrativo están en `lib/demo/geo.ts`; el resumen por municipio sale del mismo cálculo del motor. Si las teselas no cargan, el mapa avisa y la tabla de abajo trae los mismos datos.

Rutas de detalle: `/facturas/[id]`, `/proveedores/[id]`, `/asignaciones/[id]`, `/movimientos/[id]` y `/revisor/[id]`. Se generan estáticas para los códigos de la semilla y se resuelven en el navegador para los que nacen en la demo (una factura nueva, un movimiento nuevo).

## Seguridad

| Riesgo | Control |
|---|---|
| Alguien edita o borra un registro | Las tablas de movimientos, decisiones y auditoría solo admiten `INSERT`, con políticas de Supabase (RLS) y un disparador que rechaza `UPDATE`, `DELETE` y `TRUNCATE`. Hoy solo el servidor escribe, con la llave secreta en `SUPABASE_SECRET_KEY`; el navegador no tiene acceso directo (RLS sin políticas para `anon` ni `authenticated`) |
| Un rol hace lo que no le toca | RLS por rol, según la tabla de separación de funciones de [03-logica-de-negocio.md](03-logica-de-negocio.md) |
| Cambio silencioso de parámetros | Un cambio queda propuesto hasta la segunda firma, y se publica |
| Reasignación de porcentajes sin control | Aplica al instante con la firma de quien coordina, queda publicada con su justificación y entra a la bandeja del operador para revisión. Quien la aplicó no puede revisarla |
| Fuga de la llave de Croma | Solo en el servidor. Las rutas validan el rol antes de llamar a Croma |
| Datos personales | La cédula del representante se guarda cifrada. El tablero público lee solo vistas agregadas |
| Abuso de la demo | Usuarios de demo en una emergencia de demo, y un botón que la reinicia desde la semilla |

## Estructura sugerida del repositorio

```text
/
├── CLAUDE.md
├── README.md
├── docs/                 ← esta carpeta
├── app/
│   ├── (roles)/          ← pantallas por rol
│   ├── publico/          ← tablero público
│   └── api/
├── lib/
│   ├── reglas/           ← proveedor.ts, asignacion.ts, factura.ts, puntaje.ts
│   ├── croma/            ← cliente.ts (caché, tope, errores), proveedor.ts (de RUES y SECOP a las reglas), servidor.ts (la llave)
│   └── db/
├── supabase/
│   ├── migrations/
│   └── seed.sql          ← datos de demo, desde la hoja
└── tests/
    ├── reglas.test.ts    ← los casos de la hoja
    ├── bordes.test.ts    ← cada regla justo antes y justo después de su umbral
    ├── guardas.test.ts   ← quién puede hacer qué, por su mensaje de rechazo
    ├── croma.test.ts     ← cliente de Croma sin red, con respuestas ficticias
    └── croma.vivo.test.ts ← contra Croma real; solo corre con CROMA_API_KEY
```

## Orden de construcción en las 24 horas

Las horas, los responsables y los cortes están en los bloques de [10-plan-de-trabajo.md](10-plan-de-trabajo.md). En resumen:

1. Repositorio, despliegue vacío en Vercel y proyecto de Supabase (H0 a H1).
2. Tablas, semilla y motor de reglas con las pruebas de la hoja en verde (H1 a H5).
3. Del aporte a la asignación, con el cliente de Croma, su caché y la validación del proveedor (H5 a H10).
4. Facturas, recibido en terreno y bandeja de control interno (H10 a H15).
5. Cuadre, bitácora y tablero público (H15 a H19).
6. Reinicio de la demo, recorrido guiado y prueba de punta a punta; se congelan funciones a las H22 (H19 a H22).
7. Video y entrega (H22 a H24).
