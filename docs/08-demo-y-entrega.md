# 08 · Demo y entrega

El jurado recibe un link y un video de máximo 2 minutos; el guion dura 90 segundos. El link tiene que funcionar sin registro, con datos cargados y alertas a la vista desde el primer clic.

## Qué es real y qué es simulado

Decirlo de frente suma: muestra que el equipo sabe qué datos existen.

| Real | Simulado |
|---|---|
| Contratos del sismo en SECOP: el 77 % por urgencia manifiesta | Facturas de la emergencia: no son públicas, y para consultarlas en la DIAN hacen falta su CUFE y sus datos |
| IA con Claude, desde el servidor: sugiere el ítem de referencia de una línea de factura y resume el hallazgo del expediente (necesita `ANTHROPIC_API_KEY` en Vercel). Una persona confirma el ítem, y la IA no decide ni cambia un puntaje | Respuesta de la DIAN sobre el CUFE: en la demo la marca quien carga la factura («Respuesta de la DIAN (demo)»). La consulta en vivo está definida en Croma, pero no conectada (doc 09) |
| Verificación de un NIT real en el RUES y SECOP, en vivo vía Croma, desde la pantalla de Proveedores (necesita `CROMA_API_KEY` en Vercel) | Entregas en terreno y recibidos |
| | Pagos: SIIF no tiene datos abiertos |
| Normas de emergencia citadas del texto oficial | Proveedores, asignaciones y precios de referencia de la hoja (NIT 999...). Los precios no salen del SECOP: los contratos de SECOP traen el valor total, no el precio por unidad |

Frase para el video (13 de diciembre: no decir que la factura se verifica en la DIAN en vivo, porque en la demo esa respuesta es simulada): «Las cifras del sismo y la validación del NIT son reales. Los proveedores y las facturas de la demo son de prueba, porque las facturas de la emergencia no son públicas».

## Cómo entra el jurado

1. **Página de entrada con botones por rol** (`/entrar`, enlazada desde la portada). Un clic y está adentro, sin contraseña. Son usuarios de demo en una emergencia de demo.
2. **Datos ya cargados:** la semilla de [07-casos-de-prueba.md](07-casos-de-prueba.md), con alertas en todos los estados.
3. **Validación en vivo de un NIT real,** leída de caché si ya se consultó. Ningún clic del jurado gasta créditos.
4. **Botón «Reiniciar la demo»,** por si un jurado aprueba todo y deja el escenario vacío.
5. **«Cómo probarlo en dos minutos»** en el texto de la entrega (ya no va en la portada: decidido el 13 de diciembre de 2026).

Texto para la entrega, junto al link:

```text
Cómo probar Centinela en 2 minutos
1. Entra como «Contratista» e inscribe un proveedor con su NIT: verás su semáforo y por qué.
2. Entra como «Coordinadora» y solicita 30 millones para Albergue: se bloquea porque el rubro está lleno.
3. Entra como «Control interno»: tu bandeja muestra primero las facturas retenidas, cada una con su razón.
4. Abre «Tablero público»: plata por rubro, lo que se frenó y lo que queda.
Si algo quedó raro, usa «Reiniciar la demo».
```

## Recorrido de la demo

| Paso | Qué se ve | Qué demuestra |
|---|---|---|
| 1. Presupuesto | COP 1.000 millones en 7 rubros | Topes por rubro |
| 2. Validar proveedor | Albergues Express en rojo: matriculado 13 días antes del sismo, sin contratos ni ingresos. Después, un NIT real en vivo | Proveedor atípico, con datos oficiales |
| 3. Rubro al tope | 30 millones para albergue: bloqueado (240 de 250) | El control de topes |
| 4. Entra presupuesto | +250 millones: el tope sube a 312,5. La misma solicitud cabe, pero queda en revisión por el proveedor | Topes que se recalculan |
| 5. Sale presupuesto | −150 millones: salud queda sobrecomprometido y bloquea lo nuevo | No se deshace nada |
| 6. Facturas | Una repetida y una colchoneta a COP 144.500 con referencia de 85.000: retenidas | Repetidas y sobreprecio |
| 7. Factura sin respaldo y la IA | Una factura cuyo CUFE no existe en la DIAN (respuesta simulada) se retiene con 100 puntos. En el expediente, «Resumir con IA» explica el hallazgo en dos frases; al cargar, la IA sugiere el ítem desde la descripción | La IA ayuda, el motor decide |
| 8. Cuadre | 17 para pago (COP 399 millones), 5 en revisión, 13 retenidas | El saldo por rubro del PNUD |

## Guion del video (90 segundos)

El evento admite hasta 2 minutos y el reto sugiere de 1 a 1,5. El guion dura 90 segundos para dejar margen.

| Tiempo | Qué se ve | Qué se dice |
|---|---|---|
| 0:00 a 0:12 | Cifras en pantalla: COP 289.000 millones y 77 % | «Desde el sismo hay 289.000 millones contratados visibles en SECOP. El 77 % del valor en SECOP II fue por urgencia manifiesta. Los controles llegan cuando la plata ya se giró.» |
| 0:12 a 0:30 | Proveedor en rojo | «Antes de asignar, Centinela revisa al proveedor en registros oficiales. Este se creó 13 días antes del sismo y nunca le ha vendido al Estado.» |
| 0:30 a 0:50 | Bloqueo, entrada y salida de presupuesto | «Cada rubro tiene un tope. Si entra plata, los topes se recalculan. Si sale, no se deshace nada: el rubro queda sobrecomprometido y frena lo nuevo.» |
| 0:50 a 1:04 | Facturas retenidas y la IA | «Cada factura se compara con lo asignado y con un precio de referencia del ítem, que la IA ayuda a elegir. Una repetida y una colchoneta cobrada a 144.500 pesos, con una referencia de 85.000, se retienen antes del pago.» |
| 1:04 a 1:16 | Entrega en terreno (F35) y pago parcial | «El revisor cuenta lo que llegó sin ver lo facturado y firma el acta. De 300 kits llegaron 210: se giran 19,9 millones y los 8,5 restantes quedan como nota crédito.» |
| 1:16 a 1:24 | Cuadre y gasto con sus cuatro soportes | «En una pantalla: cuánto hay, cuánto se comprometió y qué parte del gasto tiene proveedor validado, rubro aprobado, factura y recibido: hoy, el 79 %.» |
| 1:24 a 1:30 | Cierre | «Centinela llega antes que la Contraloría: frena el pago en vez de investigarlo un año después.» |

El guion recorre el ciclo que pide el jurado: proveedor validado, rubro con tope, asignación, factura, recibido y la alerta (13 de diciembre de 2026). El 79 % es el de la demo recién reiniciada; si graban después de tocar la corrida, lean la cifra en «Control del gasto».

Revisen las cifras con [01-contexto.md](01-contexto.md) antes de grabar. Si citan el pagado, digan «menos del 10 %».

## Respuestas para el jurado

| Pregunta | Respuesta corta |
|---|---|
| ¿Ya existe algo así? | Colombia Compra alerta antes de contratar y la Contraloría investiga después de pagar. En el pago, que es donde sale la plata, no hay nadie. Centinela se apoya en los dos y les entrega el expediente |
| ¿No frena la ayuda? | No. La entrega no espera papeles: lo verde se paga solo. Solo lo rojo y lo ámbar esperan a una persona |
| ¿Quién la opera? | La entidad la usa, un tercero neutral como el PNUD firma los cambios de reglas y el código es abierto |
| ¿Y si la manipulan? | Nada se borra, los cambios de parámetros piden dos firmas y se publican, y los datos se verifican en la fuente, no en un PDF |
| ¿Sirve para otra cosa? | Para cualquier fondo con rubros: otras emergencias, alimentación escolar, regalías, cooperación internacional |
| ¿Es legal consultar esos datos? | Son registros públicos consultados vía Croma. Los datos de personas naturales no se publican (Ley 1581 de 2012) |

## Lista de entrega (antes del domingo 13 a las 13:00)

- [ ] Link del producto desplegado y probado en una ventana privada.
- [ ] Botones por rol, datos de demo y reinicio funcionando.
- [ ] Caché de Croma cargada para los NIT de la demo.
- [ ] Video de máximo 2 minutos.
- [ ] Texto de «Cómo probarlo en 2 minutos».
- [ ] Repositorio público, sin llaves, sin cédulas y sin la pestaña de NIT reales.
- [ ] Lista de revisión visual de [06-diseno.md](06-diseno.md).
- [ ] Opcional: pitch deck y enlace a esta carpeta de documentos.
