# 04 · Datos y Croma

Croma es el puente entre Centinela y las fuentes del Estado. Con una sola llave y una sola API, Centinela consulta la DIAN, el RUES, SECOP, la Procuraduría, SIGEP y las normas. No hace falta un convenio con cada entidad.

```mermaid
flowchart LR
    subgraph Centinela
        S[Servidor Next.js<br/>única pieza con la llave]
        K[(Caché de respuestas)]
    end
    S <--> K
    S -- POST con llave Bearer --> C[api.croma.run]
    C --> DIAN[DIAN<br/>factura electrónica y eventos]
    C --> RUES[RUES<br/>matrícula, renovación, ingresos]
    C --> SECOP[SECOP I y II<br/>perfil, contratos, sanciones]
    C --> PROC[Procuraduría<br/>antecedentes]
    C --> SIGEP[SIGEP<br/>servidores públicos]
    C --> SIDN[SIDN<br/>leyes y resoluciones]
```

## Cómo funciona Croma

- **API:** cada endpoint es un `POST` a `https://api.croma.run` con la llave en `Authorization: Bearer`. Responde JSON con la fuente y la fecha del dato (`as_of`).
- **Servidor MCP:** `https://api.croma.run/mcp`. Cada endpoint es una herramienta que puede llamar un asistente de IA. Sirve para explorar los datos sin escribir código.
- **OpenAPI 3.1:** sirve para generar el cliente. Las rutas exactas se confirman allí: abajo se escriben en forma corta.
- **Trabajos en cola:** algunas consultas, como la de la Procuraduría, responden con un trabajo. El resultado se pide en `https://api.croma.run/jobs/<id>`, sin costo, hasta que esté `completed`.

| Modo | Cómo responde | Costo |
|---|---|---|
| Dataset | Copia completa que Croma mantiene al día. Responde en milisegundos | 1 crédito |
| Lookup | Lee un registro por su clave y guarda la respuesta un tiempo | 10 créditos |
| Live lookup | Consulta la fuente en el momento, un sujeto por llamada | 10 créditos |

El plan Free da 1.500 créditos al mes. Las respuestas en caché de Croma no gastan créditos. Al 11 de diciembre de 2026 quedaban unos 1.400: revisen el saldo en platform.usecroma.com antes de construir.

## Endpoints que usa Centinela

| Para qué | Endpoint (forma corta) | Costo | Cuándo se llama |
|---|---|---|---|
| Matrícula, renovación, actividad, representante legal e ingresos por año | `rues/entity-by-nit` | 10 | Al registrar el proveedor |
| Fecha de inscripción, número de contratos, primero y último, sanciones | `secop/profile` | 1 | Al registrar el proveedor |
| Sanciones a contratistas | `secop/sanctions-search` | 1 | Al registrar el proveedor |
| Antecedentes disciplinarios | `procuraduria/disciplinary-records` | 10 | Al registrar el proveedor, con la cédula del representante legal |
| ¿El representante legal es servidor público? | `sigep/servants-search` | 1 | Al registrar el proveedor |
| Factura electrónica: emisor, comprador, total, impuestos, tenedor legítimo, validaciones y eventos | `dian_electronic_document` (herramienta MCP) | Ver la documentación | Al cargar cada factura |
| Contratos de la emergencia | `secop/contracts-search` | 1 | Para el contexto y el tablero |
| Adiciones y prórrogas | `secop/modifications-search` | 1 | Opcional |
| Normas | `sidn_norms_search` (herramienta MCP) | Ver la documentación | Solo en investigación |

## Qué devolvieron las pruebas en vivo

### RUES, Procuraduría y SIGEP (11 de diciembre)

Se validaron los 3 proveedores con los contratos más grandes del sismo. Se gastaron 63 créditos.

| | Proveedor A | Proveedor B | Proveedor C |
|---|---|---|---|
| Antigüedad en el RUES al momento del sismo | Menos de 2 años | Más de 5 años | Más de 5 años |
| Renovación | Al día | Al día | Al día |
| Contratos públicos en SECOP | 1, el del sismo | Más de 30 | Menos de 10 |
| Contrato del sismo frente a sus ingresos de un año | Más de 10 veces | Menos de la mitad | Más de 10 veces |
| Semáforo con las reglas de Centinela | Rojo | Verde | Amarillo |

Nada de esto prueba una irregularidad. En el caso C, el tipo de negocio puede explicar un contrato grande frente a los ingresos. Para eso es el semáforo, para decir qué revisar.

Las cifras exactas se dejan fuera a propósito: el monto del contrato, la fecha de matrícula y los ingresos bastan para encontrar a la empresa en SECOP.

En un repositorio público no se escriben los nombres, los NIT ni las cifras exactas de estas empresas.

### DIAN (11 de diciembre)

Se consultó una factura electrónica real de un supermercado, con su CUFE. La DIAN la devolvió completa:

- emisor, comprador, fecha, total e impuestos, que coincidieron con el PDF;
- el tenedor legítimo, que era el mismo emisor;
- ningún evento, lo normal en una compra de mostrador.

En una compra de la entidad debería aparecer el evento 032 cuando la entidad confirma que recibió.

### SECOP en Croma (11 de diciembre)

Se hicieron unas 25 consultas y se gastaron 28 créditos. Las cifras están en [01-contexto.md](01-contexto.md).

### Integración construida (12 de diciembre, noche)

Rutas exactas, tomadas del catálogo público (`https://api.croma.run/catalog`) y de su OpenAPI (`https://api.croma.run/openapi`):

| Para qué | Ruta | Parámetro | Modo | Costo |
|---|---|---|---|---|
| Matrícula, renovación, actividad e ingresos | `POST /co/rues/entity-by-nit/v1` | `document_number` | En vivo | 10 |
| Contratos y sanciones del contratista | `POST /co/secop/profile/v1` | `document` | Dataset | 1 |
| Sanciones | `POST /co/secop/sanctions-search/v1` | `provider_document` | Dataset | 1 |
| Servidores públicos | `POST /co/sigep/servants-search/v1` | `query` (nombre) | Dataset | 1 |
| Factura electrónica | `POST /co/dian/electronic-document/v1` | `cufe`, `document_number` | En vivo; puede quedar en cola (202) | 10 |

Qué respondieron las pruebas en vivo (`npm run test:croma`, con `CROMA_API_KEY` y `CROMA_NIT_PRUEBA` en el entorno; 6 de 6 pasan):

- **RUES** encontró una entidad pública conocida, con fecha de matrícula, año de renovación, actividad y estados financieros; para un NIT ficticio de la demo respondió `found: false`. De 2 a 4 segundos.
- **SECOP, sanciones** y **SIGEP** respondieron en menos de medio segundo, con `as_of` y `total`.
- **SECOP, perfil** devolvió 502 (`secop_upstream`: la fuente no estaba disponible) en todos los intentos de esa noche, tras 25 segundos. Centinela sigue con las otras fuentes, marca esa como «No disponible» y deja «Sin trayectoria» como «Sin dato».
- Un parámetro mal formado responde 400 (`invalid_param`) y una llave inválida, 401 (`invalid_api_key`). Los errores traen `error.type`, `error.code` y `error.message`.
- La cabecera `x-ratelimit-limit` informa 20.000 créditos al mes en la cuenta del equipo, no 1.500. Verificar un NIT cuesta 12 créditos la primera vez y 0 desde la caché.
- En el RUES, una empresa puede traer estados financieros sin `ordinary_revenue`: sale el aviso «Sin datos financieros».

No se probaron en vivo la DIAN (hace falta un CUFE de una factura que se pueda usar) ni la Procuraduría (consulta sobre una persona natural). El cliente ya maneja el trabajo en cola de la DIAN, probado con un doble.

## Lo que hay que saber al construir

| Hallazgo | Qué hacer |
|---|---|
| La Procuraduría no reconoce el NIT: las empresas salen como «no se encuentra registrado» | Consultar con la cédula del representante legal. Esperar el trabajo en cola |
| SIGEP busca por nombre, no por documento | Mostrar «posible coincidencia, verificar», nunca un hecho |
| En SECOP, el documento del representante a veces trae el NIT de la empresa | Detectarlo y pedir el dato |
| En `secop/modifications-search`, `added_value` parece ser el valor total tras el cambio, no lo agregado | No sumar ese campo. Reportarlo a Croma |
| El RUES trae ingresos por año, pero no se ha comprobado que todas las empresas los reporten | Si faltan, alerta «sin datos financieros» |
| No se ha verificado si el RUES trae dirección, teléfono y cédula del representante | Revisarlo en la respuesta antes de construir «datos compartidos» |
| SIIF Nación (pagos de entidades nacionales) no está en Croma ni tiene datos abiertos conocidos | En el MVP los pagos se registran a mano o por CSV |
| CHIP de la Contaduría (ejecución presupuestal territorial) sí está en Croma. Estaba caído en la prueba | Opcional, para el contexto del tablero |
| Las facturas de la emergencia no son públicas: para consultarlas en la DIAN hacen falta su CUFE y sus datos | En la demo, proveedores y contratos reales, y facturas simuladas |

## Caché y costos

- Toda respuesta de Croma se guarda con la clave (endpoint + parámetros) y la fecha de consulta.
- El proveedor se consulta una vez. «Refrescar» es una acción explícita, con su costo a la vista.
- La demo del jurado no gasta créditos: sus proveedores son ficticios (NIT 999…) y la aplicación se niega a consultarlos. Solo gasta quien escribe un NIT real en «Verificar un NIT real», con el costo a la vista.
- Cada instancia del servidor tiene un tope de créditos (`CROMA_TOPE_CREDITOS`, 240 por defecto: 20 verificaciones). Al llegar al tope responde con lo que haya en caché y lo dice.
- Una consulta rechazada antes de llegar a la fuente (400 o 401) no se cuenta contra el tope.

## Privacidad

- Se trabaja con NIT de empresas y entidades. La verificación en vivo solo pide y devuelve datos de la empresa: ni el representante legal, ni correos, ni teléfonos salen de la ruta del servidor.
- Las consultas sobre personas naturales (cédula del representante) exigen una finalidad legítima (Ley 1581 de 2012). Se guardan cifradas y nunca salen al tablero público.
- La llave de Croma vive solo en el servidor, como variable de entorno. Nunca va al navegador, al repositorio ni a un chat.
