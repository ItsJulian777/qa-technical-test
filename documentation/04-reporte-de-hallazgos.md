# Reporte de hallazgos

## Resumen

| ID | Título | Sistema | Severidad | Estado |
|---|---|---|---|---|
| DEF-01 | Se puede completar una compra con el carrito vacío | SauceDemo (UI) | **Alta** | Abierto |
| DEF-02 | El código postal acepta cualquier carácter sin validar el formato | SauceDemo (UI) | Media | Abierto |
| DEF-03 | Eliminar una reserva inexistente responde 405 en lugar de 404 | Restful Booker (API) | Media | Abierto |
| DEF-04 | La eliminación exitosa responde 201 Created | Restful Booker (API) | Baja | Abierto |
| DEF-05 | La creación de una reserva responde 200 en lugar de 201 | Restful Booker (API) | Baja | Abierto |
| DEF-06 | Las respuestas de error se devuelven en texto plano aunque el cliente pide JSON | Restful Booker (API) | Baja | Abierto |
| DEF-07 | Crear una reserva con campos faltantes provoca un error 500 | Restful Booker (API) | **Alta** | Abierto |
| DEF-08 | Un `totalprice` no numérico se acepta y se guarda como `null` | Restful Booker (API) | **Alta** | Abierto |
| DEF-09 | Se aceptan reservas con fecha de salida anterior a la de entrada | Restful Booker (API) | Media | Abierto |
| DEF-10 | Se aceptan reservas con precio total negativo | Restful Booker (API) | Media | Abierto |
| DEF-11 | La autenticación con credenciales inválidas responde 200 OK | Restful Booker (API) | Media | Abierto |

**Totales:** 11 hallazgos · 3 de severidad alta · 5 media · 3 baja. Los más relevantes son **DEF-01, DEF-07 y DEF-08**: todos permiten registrar información inválida o se quiebran ante un input incorrecto, y reflejan la misma causa raíz en la API: **ausencia de validación de entrada**.

**Escala de severidad usada**

| Severidad | Criterio |
|---|---|
| Crítica | Bloquea un flujo principal o causa pérdida de datos / dinero, sin alternativa |
| Alta | Permite un resultado de negocio incorrecto o afecta la integridad de los datos |
| Media | Comportamiento incorrecto que puede inducir errores en usuarios o integraciones, con impacto acotado |
| Baja | Desviación de estándares o convenciones, sin impacto funcional directo |

## Ambiente

| Componente | Detalle |
|---|---|
| SauceDemo | https://www.saucedemo.com · usuario `standard_user` · navegador Chrome (Windows) |
| Restful Booker | https://restful-booker.herokuapp.com (instancia pública) |
| Herramientas | Cypress 16.6.0, Node.js 24, script de exploración `api/exploratory/explorar-hallazgos.mjs` (salida completa en `documentation/evidencias/exploracion-api.log`) |
| Fecha | 2026-12-19 |

---

## DEF-01 · Se puede completar una compra con el carrito vacío

| Campo | Detalle |
|---|---|
| **Severidad** | Alta |
| **Sistema / módulo** | SauceDemo · Carrito y checkout |
| **Caso relacionado** | UI-CHK-08 |

**Descripción**
El sistema permite iniciar el checkout, avanzar al resumen y finalizar la compra sin ningún producto en el carrito. Se muestra la confirmación *"Thank you for your order!"* para un pedido vacío.

**Pasos para reproducir**
1. Iniciar sesión con `standard_user` / `secret_sauce`.
2. Sin agregar productos, hacer clic en el ícono del carrito.
3. Pulsar **Checkout**.
4. Completar nombre, apellido y código postal y pulsar **Continue**.
5. Pulsar **Finish**.

**Resultado esperado**
El botón **Checkout** debería estar deshabilitado o mostrar un mensaje indicando que el carrito está vacío, sin permitir avanzar al formulario de compra.

**Resultado actual**
El flujo avanza en todos los pasos y finaliza con la pantalla de confirmación *"Thank you for your order!"*.

**Impacto**
Se pueden generar órdenes sin productos. En un sistema real esto crearía pedidos vacíos en el back-office, podría disparar notificaciones o procesos de despacho sin contenido y ensucia los indicadores de ventas. Es una regla de negocio básica del checkout que no está implementada.

**Evidencia**
- [Resumen del pedido con el carrito vacío](evidencias/DEF-01b-resumen-carrito-vacio.png)
- [Confirmación de la compra vacía](evidencias/DEF-01-checkout-carrito-vacio.png)
- Reproducción automatizada: `ui/evidence/evidencias.cy.js`

---

## DEF-02 · El código postal acepta cualquier carácter sin validar el formato

| Campo | Detalle |
|---|---|
| **Severidad** | Media |
| **Sistema / módulo** | SauceDemo · Checkout: información del comprador |
| **Caso relacionado** | UI-CHK-09 |

**Descripción**
El campo *Zip/Postal Code* solo valida que no esté vacío. Acepta letras y símbolos y permite continuar con un valor que no corresponde a un código postal.

**Pasos para reproducir**
1. Iniciar sesión con `standard_user`.
2. Agregar cualquier producto al carrito y pulsar **Checkout**.
3. Ingresar nombre y apellido válidos y `abc!@#` como código postal.
4. Pulsar **Continue**.

**Resultado esperado**
El sistema debería rechazar el valor y mostrar un mensaje del tipo *"Postal Code is invalid"*, ya que un código postal se compone de dígitos (o de un formato alfanumérico definido según el país).

**Resultado actual**
El valor es aceptado y el flujo avanza al resumen de la compra.

**Impacto**
Datos de envío inválidos llegan al pedido, con riesgo de entregas fallidas o reprocesos. Severidad media porque no impide comprar, pero afecta la calidad de los datos de la orden.

**Nota de análisis**
No existe un requerimiento explícito del formato esperado. Se reporta porque la ausencia total de validación es un riesgo; la regla concreta (países y formatos admitidos) debería definirse con negocio.

**Evidencia**
- [Resumen del checkout con el código postal `abc!@#`](evidencias/DEF-02-codigo-postal-invalido.png)
- Reproducción automatizada: `ui/evidence/evidencias.cy.js`

---

## DEF-03 · Eliminar una reserva inexistente responde 405 en lugar de 404

| Campo | Detalle |
|---|---|
| **Severidad** | Media |
| **Sistema / endpoint** | Restful Booker · `DELETE /booking/{id}` |
| **Caso relacionado** | Exploratorio (D3) |

**Descripción**
Al eliminar una reserva que ya fue eliminada (o que no existe), la API responde `405 Method Not Allowed`. Ese código indica que el método HTTP no está soportado en el recurso, lo cual es falso: `DELETE` sí está soportado en `/booking/{id}`.

**Pasos para reproducir**
1. Obtener un token con `POST /auth`.
2. Crear una reserva con `POST /booking` y tomar el `bookingid`.
3. Eliminarla con `DELETE /booking/{bookingid}` (con el token). Responde 201.
4. Repetir `DELETE /booking/{bookingid}` con el mismo token.

**Resultado esperado**
`404 Not Found`, indicando que el recurso no existe.

**Resultado actual**
```
DELETE /booking/699
→ Status: 405 Method Not Allowed
→ Content-Type: text/plain; charset=utf-8
→ Body: Method Not Allowed
```

**Impacto**
Un cliente de la API interpretaría que la operación no está permitida (por ejemplo, un problema de permisos o de configuración) en lugar de entender que el recurso ya no existe. Esto dificulta el manejo de errores, los reintentos y el diagnóstico en integraciones.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (caso D3).

---

## DEF-04 · La eliminación exitosa responde 201 Created

| Campo | Detalle |
|---|---|
| **Severidad** | Baja |
| **Sistema / endpoint** | Restful Booker · `DELETE /booking/{id}` |
| **Caso relacionado** | API-BK-07 |

**Descripción**
Una eliminación exitosa responde `201 Created` con el body `Created`. El código 201 indica que se creó un recurso, lo cual contradice la operación realizada.

**Pasos para reproducir**
1. Obtener un token con `POST /auth`.
2. Crear una reserva con `POST /booking`.
3. Ejecutar `DELETE /booking/{bookingid}` con el token.

**Resultado esperado**
`204 No Content` (o `200 OK` si se devuelve un cuerpo con información de la operación).

**Resultado actual**
```
DELETE /booking/699
→ Status: 201 Created
→ Content-Type: text/plain; charset=utf-8
→ Body: Created
```

**Impacto**
No afecta el funcionamiento (la reserva sí se elimina), pero obliga a los clientes a programar contra un código no estándar y puede confundir monitoreos o validaciones genéricas.

**Nota de análisis**
Es el comportamiento que documenta la propia API, por eso la suite automatizada lo acepta (valida el comportamiento definido) y la desviación del estándar se reporta aquí. El mismo patrón aparece en el health check: `GET /ping` responde `201 Created` (caso H0), cuando lo esperado sería `200 OK`.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (caso D1) y suite `api/tests/booking-lifecycle.cy.js`.

---

## DEF-05 · La creación de una reserva responde 200 en lugar de 201

| Campo | Detalle |
|---|---|
| **Severidad** | Baja |
| **Sistema / endpoint** | Restful Booker · `POST /booking` |
| **Caso relacionado** | API-BK-01 |

**Descripción**
La creación exitosa de una reserva responde `200 OK`. Para la creación de un recurso, el código convencional es `201 Created`, idealmente con un header `Location` que apunte al nuevo recurso.

**Pasos para reproducir**
1. Ejecutar `POST /booking` con un payload válido.

**Resultado esperado**
`201 Created` y header `Location: /booking/{bookingid}`.

**Resultado actual**
```
POST /booking
→ Status: 200 OK
→ Content-Type: application/json; charset=utf-8
→ Body: {"bookingid":693,"booking":{...}}
```

**Impacto**
Sin impacto funcional. Desviación de la semántica HTTP que reduce la claridad del contrato.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (caso B1) y suite automatizada.

---

## DEF-06 · Las respuestas de error se devuelven en texto plano aunque el cliente pide JSON

| Campo | Detalle |
|---|---|
| **Severidad** | Baja |
| **Sistema / endpoint** | Restful Booker · `GET`, `PUT`, `DELETE /booking/{id}` |
| **Caso relacionado** | API-BK-08, API-NEG-01 a 03 |

**Descripción**
Las respuestas exitosas se devuelven en JSON, pero los errores (404, 403, 405) se devuelven en texto plano (`Not Found`, `Forbidden`, `Method Not Allowed`), incluso cuando el request incluye `Accept: application/json`.

**Pasos para reproducir**
1. Ejecutar `GET /booking/999999999` con el header `Accept: application/json`.

**Resultado esperado**
Una respuesta JSON consistente con el resto de la API, por ejemplo `{"error": "Booking not found"}`, con `Content-Type: application/json`.

**Resultado actual**
```
GET /booking/999999999
→ Status: 404 Not Found
→ Content-Type: text/plain; charset=utf-8
→ Body: Not Found
```

**Impacto**
Los clientes que parsean siempre la respuesta como JSON fallan al recibir un error, lo que complica el manejo de errores. Tampoco se entrega un mensaje descriptivo del problema.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (casos D2, D3, N1, N2).

---

## DEF-07 · Crear una reserva con campos faltantes provoca un error 500

| Campo | Detalle |
|---|---|
| **Severidad** | Alta |
| **Sistema / endpoint** | Restful Booker · `POST /booking` |
| **Caso relacionado** | API-NEG-04 · Exploratorio (B2, B6) |

**Descripción**
Cuando el payload no incluye un campo obligatorio, o se envía vacío, la API no valida la entrada y responde `500 Internal Server Error`, sin indicar qué campo falta.

**Pasos para reproducir**
1. Ejecutar `POST /booking` con un payload válido pero sin el campo `firstname`.
2. Ejecutar `POST /booking` con el body `{}`.

**Resultado esperado**
`400 Bad Request` con un mensaje que indique los campos faltantes, por ejemplo `{"error": "firstname is required"}`.

**Resultado actual**
```
POST /booking
Body enviado: {"lastname":"QA","totalprice":100,"depositpaid":true,"bookingdates":{...},"additionalneeds":"Breakfast"}
→ Status: 500 Internal Server Error
→ Content-Type: text/plain; charset=utf-8
→ Body: Internal Server Error

POST /booking
Body enviado: {}
→ Status: 500 Internal Server Error
→ Body: Internal Server Error
```

**Impacto**
Un error de datos del cliente se presenta como una falla del servidor. Esto confunde a los consumidores de la API (no saben qué corregir), dispara alertas de monitoreo como si el servicio estuviera caído y sugiere que la entrada llega sin validar a la capa de persistencia, lo que también es un riesgo de seguridad y estabilidad.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (casos B2 y B6). La suite automatizada (API-NEG-04) confirma que la reserva no se crea; el status recibido es 500.

---

## DEF-08 · Un `totalprice` no numérico se acepta y se guarda como `null`

| Campo | Detalle |
|---|---|
| **Severidad** | Alta |
| **Sistema / endpoint** | Restful Booker · `POST /booking` |
| **Caso relacionado** | API-NEG-06 · Exploratorio (B4) |

**Descripción**
Al enviar `totalprice` con un texto (`"abc"`), la API no rechaza el request: crea la reserva y guarda el precio como `null`. El valor enviado se pierde sin aviso.

**Pasos para reproducir**
1. Ejecutar `POST /booking` con un payload válido, cambiando `totalprice` por `"abc"`.
2. Revisar el campo `booking.totalprice` de la respuesta.

**Resultado esperado**
`400 Bad Request` indicando que `totalprice` debe ser numérico. No debe crearse la reserva.

**Resultado actual**
```
POST /booking
Body enviado: {"firstname":"Explorer",...,"totalprice":"abc",...}
→ Status: 200 OK
→ Body: {"bookingid":696,"booking":{"firstname":"Explorer",...,"totalprice":null,...}}
```

**Impacto**
Se crean reservas sin precio, con éxito aparente. Es una **corrupción silenciosa de datos**: el cliente cree que la operación fue correcta y el problema solo aparece después (facturación, reportes, cobros). Es más grave que un error explícito, porque nadie se entera en el momento.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (caso B4).

---

## DEF-09 · Se aceptan reservas con fecha de salida anterior a la de entrada

| Campo | Detalle |
|---|---|
| **Severidad** | Media |
| **Sistema / endpoint** | Restful Booker · `POST /booking` |
| **Caso relacionado** | API-NEG-05 · Exploratorio (B3) |

**Descripción**
La API crea reservas en las que `checkout` es anterior a `checkin`, una combinación imposible desde el punto de vista del negocio.

**Pasos para reproducir**
1. Ejecutar `POST /booking` con `"bookingdates": {"checkin": "2027-01-15", "checkout": "2027-01-10"}`.

**Resultado esperado**
`400 Bad Request` indicando que la fecha de salida debe ser posterior a la de entrada.

**Resultado actual**
```
POST /booking
Body enviado: {...,"bookingdates":{"checkin":"2027-01-15","checkout":"2027-01-10"},...}
→ Status: 200 OK
→ Body: {"bookingid":695,"booking":{...,"bookingdates":{"checkin":"2027-01-15","checkout":"2027-01-10"},...}}
```

**Impacto**
Reservas con duración negativa que afectarían el cálculo de noches, la disponibilidad de habitaciones y la facturación.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (caso B3).

---

## DEF-10 · Se aceptan reservas con precio total negativo

| Campo | Detalle |
|---|---|
| **Severidad** | Media |
| **Sistema / endpoint** | Restful Booker · `POST /booking` |
| **Caso relacionado** | Exploratorio (B5) |

**Descripción**
La API acepta y guarda un `totalprice` negativo (`-500`).

**Pasos para reproducir**
1. Ejecutar `POST /booking` con `"totalprice": -500`.

**Resultado esperado**
`400 Bad Request`, ya que el precio de una reserva no puede ser negativo.

**Resultado actual**
```
POST /booking
Body enviado: {...,"totalprice":-500,...}
→ Status: 200 OK
→ Body: {"bookingid":697,"booking":{...,"totalprice":-500,...}}
```

**Impacto**
Un precio negativo podría interpretarse como un saldo a favor del cliente en procesos de facturación. Se clasifica como media porque requiere un input claramente erróneo, pero no tiene ninguna barrera.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (caso B5).

---

## DEF-11 · La autenticación con credenciales inválidas responde 200 OK

| Campo | Detalle |
|---|---|
| **Severidad** | Media |
| **Sistema / endpoint** | Restful Booker · `POST /auth` |
| **Caso relacionado** | API-AUTH-02 · Exploratorio (A2) |

**Descripción**
Un intento de autenticación con una contraseña incorrecta responde `200 OK`, con el body `{"reason":"Bad credentials"}`. El fallo solo se puede detectar leyendo el contenido de la respuesta.

**Pasos para reproducir**
1. Ejecutar `POST /auth` con `{"username": "admin", "password": "clave-incorrecta"}`.

**Resultado esperado**
`401 Unauthorized` con el mensaje de error.

**Resultado actual**
```
POST /auth
→ Status: 200 OK
→ Content-Type: application/json; charset=utf-8
→ Body: {"reason":"Bad credentials"}
```

**Impacto**
Cualquier cliente que evalúe solo el status code considerará exitoso un login fallido y continuará sin token, lo que provoca errores posteriores difíciles de rastrear. También dificulta detectar intentos de acceso fallidos en monitoreo y auditoría de seguridad.

**Evidencia**
[Log de exploración](evidencias/exploracion-api.log) (caso A2).

---

## Análisis general

- **Causa raíz común en la API:** 6 de los 9 hallazgos de Restful Booker (DEF-07 a DEF-11, y en parte DEF-03) se originan en la **falta de validación de entrada y de manejo de errores**. Se recomienda una capa de validación de esquema en el servidor (tipos, obligatorios, rangos y reglas entre campos) que responda `400` con mensajes descriptivos, y un formato de error JSON uniforme.
- **Semántica HTTP:** DEF-04, DEF-05, DEF-06 y DEF-11 son desviaciones del estándar HTTP. Por separado son de impacto bajo o medio, pero en conjunto obligan a cada cliente a conocer las particularidades de esta API en lugar de apoyarse en convenciones.
- **Reglas de negocio en la UI:** en SauceDemo, los flujos principales funcionan correctamente (montos, carrito, validación de campos vacíos), pero faltan reglas de negocio en los bordes: carrito vacío (DEF-01) y formato de datos (DEF-02).

---

## Comportamientos verificados como correctos

| Verificación | Resultado |
|---|---|
| `PUT` sin token | 403 Forbidden y la reserva no se modifica ✅ |
| `DELETE` sin token | 403 Forbidden y la reserva sigue existiendo ✅ |
| `GET` de una reserva eliminada | 404 Not Found ✅ |
| Autenticación con credenciales válidas | 200 OK y un token ✅ |
| Datos enviados vs. recibidos en `POST`, `GET` y `PUT` | Coinciden ✅ |
| `GET /booking` bajo carga (10 VUs) | 0 % de errores, P95 216 ms ✅ |
| Checkout sin datos obligatorios (nombre, apellido, código postal) | Mensaje de error correcto para cada campo ✅ |
| Cálculo `Subtotal + Impuesto = Total` | Correcto ✅ |
