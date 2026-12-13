# 02 · Producto

Centinela es una bandeja de alertas para el fondo de una emergencia. Cada actor entra, ve lo que tiene pendiente, revisa, verifica y cierra. Lo que está en verde no le pide nada a nadie. Lo que está en rojo no se paga hasta que alguien firme.

**Promesa:** ningún peso sale sin pasar por el centinela. Si el rubro está lleno, el proveedor es dudoso o la factura no cuadra, el pago se detiene antes del giro.

## Principios de experiencia

- **Rápido primero.** En una emergencia nadie llena formularios largos. Registrar es subir el XML de la factura, escanear un código o escribir un NIT.
- **Lo pendiente manda.** La pantalla de inicio de cada rol dice qué tiene por hacer hoy, ordenado por riesgo.
- **La entrega no espera papeles.** El control se hace sobre el pago, no sobre la ayuda.
- **Todo explicado.** Cada alerta dice la regla, el dato y la fuente.
- **Primera vez, guiada.** Un recorrido de 3 o 4 pasos por rol.

## Actores y módulos

| Actor | Quién es en la vida real | Qué ve al entrar | Qué puede hacer |
|---|---|---|---|
| Coordinadora de la emergencia | UNGRD, consejo de gestión del riesgo, alcaldía o gobernación | Lo que necesita su decisión: rubros en alerta o sobrecomprometidos, con la reasignación propuesta, y la tabla de rubros | Abrir una emergencia, registrar entradas y salidas (cada aporte libre o con destino a un rubro), repartir y reasignar porcentajes entre rubros, solicitar asignaciones, proponer cambios de parámetros |
| Operador independiente | PNUD u otro tercero neutral | Cambios de parámetros pendientes de firma y reasignaciones por revisar | Firmar, como segunda parte, cambios de topes y parámetros, y revisar después las reasignaciones |
| Contratista | La empresa que vende | Su inscripción y el estado de cada factura | Inscribirse solo con el NIT y un correo (Centinela consulta el RUES, la DIAN y SECOP), cargar su factura (XML o CUFE) y ver en qué paso va y por qué está retenida |
| Revisor | Funcionario o líder comunitario que verifica la entrega en el punto | Entregas por verificar, primero las de hoy | Confirmar desde el celular la cantidad recibida, su estado y una foto |
| Control interno | Funcionario de control interno de la entidad | Bandeja de alertas ámbar y rojas, la más grave primero | Aprobar con nota, pedir soporte o nota crédito, rechazar, liberar con segunda firma |
| Pagos | Ordenador del gasto o tesorería | Facturas para pago | Registrar el pago (CSV en el MVP) |
| Público | Ciudadanía, veedurías, periodistas, Contraloría | Tablero público | Ver cifras agregadas y alertas resueltas |

Los roles siguen el lienzo de Jean Pierre, [«Centinela · Presupuesto y alertas»](https://claude.ai/artifact/HRnveUVkPXDuXX1eEJWA2r) (decidido el 12 de diciembre de 2026): coordinadora, contratista, revisor y control interno. El **revisor** es quien verifica la entrega en terreno; quien decide sobre las alertas es **control interno**. Pagos y el operador se mantienen aunque el lienzo no los nombre así: firman lo que nadie puede hacer solo (ver la separación de funciones en [03-logica-de-negocio.md](03-logica-de-negocio.md)).

## Flujo de una emergencia

Ejemplo: el sismo del 10 de agosto de 2026, con el fondo de la demo (COP 1.000 millones al abrir) y la factura F35 de [07-casos-de-prueba.md](07-casos-de-prueba.md).

```mermaid
sequenceDiagram
    autonumber
    participant CO as Coordinadora
    participant O as Operador (PNUD)
    participant CT as Contratista
    participant CR as Croma
    participant T as Revisor (terreno)
    participant R as Control interno
    participant P as Pagos
    CO->>O: Abre la emergencia: fecha, fondo y rubros con topes
    O-->>CO: Firma. Queda publicado
    CT->>CR: Se inscribe con su NIT (RUES, DIAN, SECOP, SIGEP)
    CR-->>CT: Semáforo del proveedor con razones
    CO->>CO: Asignación: rubro, proveedor y monto
    Note over CO,CT: Bloqueada si no cabe en el tope. En revisión si el proveedor está en rojo
    T->>T: Confirma la entrega: llegaron 210 de 300 kits de aseo
    CT->>CR: Carga la factura (XML o CUFE) y se verifica en la DIAN
    CR-->>CT: Existe, emisor y total coinciden, evento 032
    Note over CT,R: Centinela calcula puntaje y semáforo: rojo (40), se facturó más de lo entregado
    R->>R: Pide nota crédito por 90 kits, o la libera con justificación y segunda firma
    R->>P: Factura para pago
    P->>P: Paga a la cuenta registrada del proveedor
    Note over CO,P: El tablero público se actualiza y el expediente queda listo para la Contraloría
```

1. **Hora cero.** Se declara la emergencia. La coordinadora abre el evento, pone la fecha y el fondo y lo reparte por rubros. El operador lo firma y queda publicado.
2. **Primeras horas.** El proveedor de kits de aseo se inscribe con su NIT y un correo, sin subir papeles. Centinela lo consulta en segundos. Una empresa con años e ingresos acordes sale en verde. Una creada hace un mes sale en ámbar o rojo, con la razón, y la coordinadora decide si igual se le compra.
3. **El pedido.** La asignación (300 kits de aseo a COP 95.000, para Pereira) se descuenta del tope de aseo y no alimentarios como compromiso.
4. **La entrega.** El revisor verifica en terreno lo que llegó: 210 kits.
5. **La factura.** El contratista carga su factura electrónica (XML o CUFE). Centinela la verifica en la DIAN y la cruza con la orden y la entrega. Facturan 300 y llegaron 210: entrega parcial, 40 puntos, Retenida.
6. **La revisión.** Control interno ve primero lo rojo y lo ámbar, y tiene 48 horas. Pide nota crédito por los 90 kits que faltan, o la libera con justificación y la segunda firma de pagos.
7. **El pago.** Lo verde sale en su fecha, a la cuenta registrada.
8. **Siempre.** El tablero muestra lo comprometido, lo pagado y lo que queda por rubro. Al cerrar, la Contraloría recibe el expediente.

## Tablero público

| Bloque | Qué muestra |
|---|---|
| Plata por rubro | Tope, comprometido, pagado y saldo. En rojo si llega al tope |
| Semáforo general | Facturas en verde, ámbar y rojo, y cuánta plata se frenó |
| Proveedores | Quién recibe qué porcentaje, para ver la concentración |
| Tiempos | Días promedio hasta el pago y revisiones pendientes: el control no frena la ayuda |
| Mapa | Dónde se entregó cada cosa (opcional en el MVP) |

Reglas del tablero:

- Es público solo lo agregado y lo resuelto.
- Una alerta sin revisar no se publica con nombre propio: puede ser un error y dañar a un proveedor honesto.
  - Cómo se aplica (13 de diciembre de 2026, `lib/demo/publico.ts`): un proveedor en verde se nombra. Uno con alertas (amarillo o rojo) solo se nombra cuando control interno ya aprobó o rechazó una de sus asignaciones y ninguna sigue En revisión.
  - Mientras tanto, en la tabla, la gráfica y el CSV sale como «Proveedor con alertas por revisar», sin NIT, sumado con los demás de su rubro. Su plata sí cuenta en todas las cifras.
- Las cédulas y los datos personales nunca salen al público (Ley 1581 de 2012).

## Quién opera Centinela

El poder se reparte entre tres papeles, para que nadie lo tenga todo.

| Papel | Quién | Qué puede | Qué no puede |
|---|---|---|---|
| Usa | La entidad que gasta: UNGRD o alcaldía | Cargar, asignar, aprobar pagos | Cambiar reglas sola |
| Opera | Un tercero independiente. En emergencias, el PNUD encaja: es neutral y ya administra fondos de este tipo | Firmar cambios de parámetros y custodiar el registro | Aprobar pagos |
| Cuida el código | Un repositorio abierto, mantenido por el equipo o una comunidad | Mejorar el software | Aprobar pagos ni decidir nada |

Contra el riesgo político:

- Ningún cargo puede apagar Centinela ni mover un tope en silencio.
- Cada cambio de parámetros pide dos firmas y queda publicado.
- Cada reasignación de porcentajes entre rubros aplica al instante, para no frenar la atención, pero queda publicada con su justificación y el operador la revisa después.
- Si cambia el gobierno, la herramienta sigue igual, y cualquier ajuste se nota.

## Cómo se blinda

1. **No se le cree a ningún PDF.** Todo se verifica en la fuente: la factura en la DIAN, la empresa en el RUES y los contratos en SECOP.
2. **Se detecta la rosca.** Se cruzan datos entre proveedores: dirección, teléfono, cuenta bancaria y representante legal. Hay alertas por concentración y por quién aprueba siempre.
3. **Separación de funciones.** Quien pide no recibe ni aprueba el pago (ver [03-logica-de-negocio.md](03-logica-de-negocio.md)).
4. **La plata va solo a la cuenta registrada.** Un cambio de última hora es alerta.
5. **Precio de referencia.** En la urgencia se puede contratar sin precio pactado (Ley 80, art. 41), y por eso se compara contra un precio de mercado.
6. **Un registro que no se borra,** listo para la Contraloría.
7. **Reglas abiertas.** Cualquiera puede ver por qué algo salió rojo.

Frase para el pitch: «Centinela no te pide que confíes en nadie, ni siquiera en Centinela».

## Otros usos

Centinela no es «la app del terremoto». Es un motor de reglas que se configura por evento: fecha, rubros, topes y parámetros.

- **Otras emergencias:** inundaciones, temporada de lluvias, incendios forestales, una pandemia.
- **Gasto público corriente:** el Programa de Alimentación Escolar, obras con regalías, compras de alcaldías.
- **Fondos de cooperación:** el PNUD y otras agencias que rinden cuentas a donantes.
- **Empresas privadas:** aseguradoras o compañías que controlan gastos y proveedores.

Para que sea sostenible, se apoya en datos que ya existen (DIAN, RUES, SECOP) y tiene un costo bajo: el proveedor se consulta una sola vez. Croma tiene además una oferta gratuita para entidades públicas.

## Qué entra en el MVP

| Módulo | MVP del hackathon | Después |
|---|---|---|
| Presupuesto y rubros con topes | Sí | |
| Validación de proveedor con Croma | Sí, con caché | Refresco periódico y monitores |
| Asignaciones con bloqueo y revisión | Sí | |
| Facturas: carga, verificación en la DIAN, alertas y puntaje | Sí | Lectura del XML UBL completo |
| Bandeja de alertas por rol | Sí | |
| Confirmación de entrega en terreno | Simple: cantidad y foto | Código QR y geolocalización |
| Pagos | Registro manual o CSV | Integración con SIIF u otro sistema financiero, por confirmar |
| Tablero público | Sí, con cifras agregadas | Mapa |
| Expediente para la Contraloría | Exportación en CSV o PDF | |
| Cruce de datos entre proveedores | Si sobra tiempo | |
