# Diseño de escenarios y casos de prueba

**Convenciones**

- **Tipo:** POS = positivo · NEG = negativo · NEG-BIZ = regla de negocio · FUN = funcional
- **Prioridad:** P1 crítica · P2 alta · P3 media · P4 baja (según la estrategia de pruebas)
- **Auto:** Sí = se automatiza en esta entrega · Pendiente = candidato para automatizar más adelante · No = manual / no se automatiza

---

## 1. Datos de prueba

### SauceDemo

| Dato | Valor | Uso |
|---|---|---|
| Usuario válido | `standard_user` / `secret_sauce` | Flujos principales |
| Usuario bloqueado | `locked_out_user` / `secret_sauce` | Login negativo |
| Credenciales inválidas | `usuario_invalido` / `clave_invalida` | Login negativo |
| Datos de checkout | Nombre `Julian`, Apellido `QA`, Código postal `110111` | Checkout positivo |
| Datos de checkout incompletos | Combinaciones con un campo vacío (ver UI-CHK-02 a 04) | Checkout negativo (data-driven) |

> Los productos **no** se definen como dato fijo: se seleccionan dinámicamente leyendo los precios del catálogo.

### Restful Booker

| Dato | Valor |
|---|---|
| Credenciales de autenticación | `admin` / `password123` (documentadas públicamente por la API) |
| Reserva base | `firstname`, `lastname`, `totalprice`, `depositpaid`, `bookingdates.checkin`, `bookingdates.checkout`, `additionalneeds`, generados por un *builder* con valores únicos por ejecución |
| Datos de actualización | Cambio de `firstname`, `totalprice` y `additionalneeds` |
| Id inexistente | Un id muy alto no utilizado (p. ej. `999999999`) |

---

## 2. Escenarios UI – SauceDemo

### 2.1 Login

| ID | Caso | Tipo | Pasos / datos | Resultado esperado | Prior. | Auto |
|---|---|---|---|---|---|---|
| UI-LOG-01 | Login exitoso con usuario estándar | POS | Ingresar `standard_user` / `secret_sauce` | Redirige a `/inventory.html` y se muestra el catálogo | P1 | Sí (precondición de todos los flujos) |
| UI-LOG-02 | Login con credenciales inválidas | NEG | Usuario y clave inválidos | Mensaje *"Epic sadface: Username and password do not match any user in this service"*; permanece en login | P2 | Pendiente |
| UI-LOG-03 | Login con usuario bloqueado | NEG | `locked_out_user` | Mensaje *"Epic sadface: Sorry, this user has been locked out."* | P3 | Pendiente |
| UI-LOG-04 | Login con campos vacíos | NEG | Sin usuario / sin clave | Mensaje *"Username is required"* / *"Password is required"* | P3 | Pendiente |
| UI-LOG-05 | Acceso directo a una página interna sin sesión | NEG | Abrir `/inventory.html` sin login | Redirige al login con mensaje de acceso restringido | P3 | Pendiente |

### 2.2 Catálogo y ordenamiento

| ID | Caso | Tipo | Pasos / datos | Resultado esperado | Prior. | Auto |
|---|---|---|---|---|---|---|
| UI-CAT-01 | Ordenar por *Price (low to high)* | FUN | Seleccionar la opción de ordenamiento | Los precios mostrados quedan en orden ascendente (se valida comparando la lista completa contra la misma lista ordenada en código) | P2 | Sí (parte del Flujo 1) |
| UI-CAT-02 | Ordenar por *Price (high to low)* | FUN | Seleccionar la opción | Precios en orden descendente | P3 | Pendiente |
| UI-CAT-03 | Ordenar por nombre A-Z / Z-A | FUN | Seleccionar cada opción | Nombres en orden alfabético correspondiente | P4 | Pendiente |
| UI-CAT-04 | Consistencia de precio entre catálogo, carrito y resumen | NEG-BIZ | Agregar un producto y recorrer hasta el resumen | El precio es idéntico en las tres vistas | P2 | Sí (cubierto en Flujo 1) |

### 2.3 Carrito

| ID | Caso | Tipo | Pasos / datos | Resultado esperado | Prior. | Auto |
|---|---|---|---|---|---|---|
| UI-CAR-01 | Agregar 3 productos distintos | POS | Agregar 3 productos seleccionados dinámicamente | Contador del carrito = 3; los 3 productos aparecen en el carrito | P1 | Sí (Flujo 2) |
| UI-CAR-02 | Eliminar el producto de mayor precio | NEG-BIZ | Desde el carrito, identificar por precio el más caro y eliminarlo | Contador = 2; el producto eliminado ya no está y los otros 2 sí | P1 | Sí (Flujo 2) |
| UI-CAR-03 | Empate de precio máximo | NEG-BIZ | Carrito con dos productos del mismo precio máximo | La regla elimina exactamente **un** producto y el contador baja en 1 | P3 | No (se controla en la lógica de selección: se eligen productos con precios distintos) |
| UI-CAR-04 | Eliminar todos los productos | FUN | Eliminar uno a uno | El contador desaparece y el carrito queda vacío | P3 | Pendiente |
| UI-CAR-05 | Persistencia del carrito al recargar | FUN | Agregar productos y recargar la página | Los productos y el contador se mantienen | P3 | Pendiente |
| UI-CAR-06 | Botón *Add to cart* cambia a *Remove* | FUN | Agregar un producto | El botón del producto cambia a *Remove* | P4 | No (bajo valor, se valida implícitamente) |

### 2.4 Checkout

| ID | Caso | Tipo | Pasos / datos | Resultado esperado | Prior. | Auto |
|---|---|---|---|---|---|---|
| UI-CHK-01 | Checkout sin ningún dato obligatorio | NEG | Pulsar *Continue* con el formulario vacío | Mensaje *"Error: First Name is required"*; no avanza al paso 2 | P1 | Sí (Flujo 2) |
| UI-CHK-02 | Checkout sin nombre | NEG | Apellido y código postal llenos | *"Error: First Name is required"* | P2 | Sí (data-driven) |
| UI-CHK-03 | Checkout sin apellido | NEG | Nombre y código postal llenos | *"Error: Last Name is required"* | P2 | Sí (data-driven) |
| UI-CHK-04 | Checkout sin código postal | NEG | Nombre y apellido llenos | *"Error: Postal Code is required"* | P2 | Sí (data-driven) |
| UI-CHK-05 | Compra completa con productos de menor y mayor precio | POS | Flujo 1 completo | Llega a la confirmación *"Thank you for your order!"* | P1 | Sí (Flujo 1) |
| UI-CHK-06 | `Subtotal + Impuesto = Total` | NEG-BIZ | En el resumen, extraer los tres montos | La suma, calculada en código (en centavos), es igual al total mostrado | P1 | Sí (Flujo 1) |
| UI-CHK-07 | Subtotal = suma de los precios de los productos agregados | NEG-BIZ | Comparar el subtotal con los precios capturados en el catálogo | Coinciden exactamente | P1 | Sí (Flujo 1) |
| UI-CHK-08 | Checkout con carrito vacío | NEG-BIZ | Ir al carrito sin productos y pulsar *Checkout* | El sistema **no** debería permitir iniciar una compra sin productos | P2 | Pendiente (posible hallazgo: verificar comportamiento) |
| UI-CHK-09 | Código postal con formato inválido | NEG | Código postal con letras/símbolos (`abc!@#`) | Debería rechazarse o validarse el formato | P3 | No (no hay requerimiento de formato; se documenta como observación si se acepta) |
| UI-CHK-10 | Cancelar el checkout | FUN | Pulsar *Cancel* en el paso 1 o 2 | Vuelve al carrito / catálogo y conserva los productos | P3 | Pendiente |
| UI-CHK-11 | Carrito vacío después de la compra | FUN | Completar una compra y volver al catálogo | El contador del carrito desaparece | P2 | Pendiente |

---

## 3. Escenarios API – Restful Booker

| ID | Caso | Tipo | Request | Resultado esperado | Prior. | Auto |
|---|---|---|---|---|---|---|
| API-AUTH-01 | Obtener token con credenciales válidas | POS | `POST /auth` | 200 y un `token` no vacío | P1 | Sí |
| API-AUTH-02 | Obtener token con credenciales inválidas | NEG | `POST /auth` con clave errada | No retorna token (la API responde `{"reason":"Bad credentials"}`) | P3 | Pendiente |
| API-BK-01 | Crear una reserva | POS | `POST /booking` con payload válido | Status de éxito; respuesta con `bookingid` numérico y objeto `booking` | P1 | Sí |
| API-BK-02 | Validar la estructura de la respuesta de creación | POS | — | La respuesta cumple el esquema JSON (tipos y campos obligatorios) | P1 | Sí |
| API-BK-03 | Datos enviados vs. recibidos al crear | NEG-BIZ | — | Cada campo de `booking` coincide con el payload enviado | P1 | Sí |
| API-BK-04 | Consultar la reserva creada | POS | `GET /booking/{bookingid}` | 200; los datos coinciden con los creados | P1 | Sí |
| API-BK-05 | Actualizar la reserva | POS | `PUT /booking/{bookingid}` con token | 200; la respuesta refleja los cambios | P1 | Sí |
| API-BK-06 | Verificar la actualización | POS | `GET /booking/{bookingid}` | Los campos actualizados persisten; el resto no cambia | P1 | Sí |
| API-BK-07 | Eliminar la reserva | POS | `DELETE /booking/{bookingid}` con token | Status de éxito según la documentación de la API (201) | P1 | Sí |
| API-BK-08 | Verificar que la reserva ya no existe | NEG | `GET /booking/{bookingid}` | 404 Not Found | P1 | Sí |
| API-BK-09 | Tiempo de respuesta | FUN | Todas las operaciones del ciclo | Cada respuesta por debajo del umbral definido (p. ej. 3 s, tolerante al *cold start*) | P2 | Sí |
| API-NEG-01 | Actualizar sin token | NEG | `PUT /booking/{id}` sin cookie | 403 Forbidden; la reserva no cambia | P2 | Sí |
| API-NEG-02 | Eliminar sin token | NEG | `DELETE /booking/{id}` sin cookie | 403 Forbidden; la reserva sigue existiendo | P2 | Sí |
| API-NEG-03 | Consultar un id inexistente | NEG | `GET /booking/999999999` | 404 Not Found | P2 | Sí |
| API-NEG-04 | Crear con payload incompleto | NEG | `POST /booking` sin campos obligatorios | Debería responder 400 Bad Request con un mensaje claro | P2 | Sí (posible hallazgo: verificar comportamiento real) |
| API-NEG-05 | Crear con fechas incoherentes | NEG-BIZ | `checkout` anterior a `checkin` | Debería rechazarse | P3 | Pendiente (posible hallazgo) |
| API-NEG-06 | Crear con tipos inválidos | NEG | `totalprice: "abc"` | Debería rechazarse con 400 | P3 | Pendiente |
| API-HC-01 | Health check | POS | `GET /ping` | Servicio disponible | P2 | Sí (criterio de entrada / warm-up) |

---

## 4. Escenario de rendimiento

| ID | Caso | Configuración | Métricas | Criterio de aceptación (definido antes de ejecutar) | Prior. | Auto |
|---|---|---|---|---|---|---|
| PERF-01 | Carga sobre `GET /booking` | 10 VUs, ramp-up 30 s, duración 2 min, con warm-up previo | Tiempo promedio, P90, P95, throughput, % de errores | Thresholds de k6: P90 < 1,5 s, P95 < 2 s, errores < 1 % | P3 | Sí (k6) |

---

## 5. Casos priorizados para automatización y justificación

**Criterios usados para decidir qué automatizar:**

1. **Riesgo de negocio:** ¿un fallo aquí afecta dinero, datos o la capacidad de comprar?
2. **Frecuencia en regresión:** ¿se debe verificar en cada cambio?
3. **Estabilidad:** ¿el resultado es determinístico y no depende de criterio visual?
4. **Costo / beneficio:** ¿automatizarlo cuesta poco frente a lo que protege?
5. **Valor como dato:** casos que solo cambian el dato de entrada (data-driven) se automatizan con una sola prueba parametrizada.

**Automatizados en esta entrega:**

| Grupo | Casos | Justificación |
|---|---|---|
| Flujo 1 – Compra | UI-LOG-01, UI-CAT-01, UI-CAT-04, UI-CHK-05, UI-CHK-06, UI-CHK-07 | Cubren el riesgo principal (R1, montos incorrectos) y el flujo que genera ingresos. Se ejecutan en cada regresión |
| Flujo 2 – Carrito | UI-CAR-01, UI-CAR-02, UI-CHK-01 a 04 | Validan integridad del carrito y la regla de datos obligatorios. La regla "eliminar por precio" es lógica de negocio que una revisión manual repetida pasaría por alto con facilidad. Los casos UI-CHK-02 a 04 solo cambian el dato de entrada, por lo que se cubren con una única prueba parametrizada a muy bajo costo |
| Ciclo de vida API | API-AUTH-01, API-BK-01 a 09, API-HC-01 | Es el CRUD central del servicio; las pruebas de API son rápidas, estables y baratas, lo que las hace ideales para el pipeline |
| Negativos API | API-NEG-01 a 04 | Protegen la seguridad (operaciones sin token) y el manejo de errores, con muy bajo costo adicional |
| Rendimiento | PERF-01 | Requerido por la prueba; se ejecuta en un job separado del pipeline |

**Candidatos para una siguiente iteración (pendientes):** los negativos de login, los demás ordenamientos y los negativos adicionales de API. Tienen valor en regresión, pero su riesgo es menor que el de los flujos críticos.

**No automatizados:** casos de bajo valor que ya quedan cubiertos de forma implícita (UI-CAR-06), los que no tienen un requerimiento claro contra el cual afirmar (UI-CHK-09) o los que se controlan en el diseño de la prueba (UI-CAR-03).

> Los casos marcados como *posible hallazgo* se ejecutan y, si el comportamiento real se aparta del esperado, se documentan en el reporte de hallazgos.

---

## 6. Especificación de escenarios en Gherkin (BDD)

Los escenarios principales se especifican en Gherkin para que negocio y QA compartan una descripción legible del comportamiento esperado. **No se automatizan con Cucumber** en esta entrega (ver la justificación al final). Las pruebas automatizadas en Cypress implementan exactamente estos escenarios.

### 6.1 Compra en SauceDemo (Flujo 1)

```gherkin
# language: es
Característica: Compra de productos con validación de montos
  Como cliente de la tienda
  Quiero comprar productos y ver montos correctos
  Para pagar exactamente lo que corresponde

  Antecedentes:
    Dado que el usuario inició sesión como "standard_user"

  # UI-CAT-01, UI-CHK-05, UI-CHK-06, UI-CHK-07
  Escenario: Compra del producto de menor y de mayor precio
    Cuando ordena el catálogo por "Price (low to high)"
    Entonces los productos se muestran ordenados de menor a mayor precio
    Cuando agrega al carrito el producto de menor precio del catálogo
    Y agrega al carrito el producto de mayor precio del catálogo
    Entonces el contador del carrito muestra 2
    Y el carrito contiene exactamente esos 2 productos con el precio del catálogo
    Cuando completa el checkout con datos válidos
    Entonces el subtotal es igual a la suma de los precios de los productos seleccionados
    Y el subtotal más el impuesto es igual al total
    Cuando finaliza la compra
    Entonces se muestra el mensaje "Thank you for your order!"
    Y el carrito queda vacío
```

### 6.2 Carrito y validaciones del checkout (Flujo 2)

```gherkin
# language: es
Característica: Gestión del carrito y datos obligatorios del checkout
  Como cliente de la tienda
  Quiero administrar los productos de mi carrito
  Para comprar solo lo que necesito, con mis datos completos

  Antecedentes:
    Dado que el usuario inició sesión como "standard_user"

  # UI-CAR-01, UI-CAR-02, UI-CHK-01
  Escenario: Eliminar el producto de mayor precio e intentar continuar sin datos
    Cuando agrega al carrito 3 productos con precios distintos
    Entonces el contador del carrito muestra 3
    Cuando elimina del carrito el producto de mayor precio
    Entonces el contador del carrito muestra 2
    Y el carrito conserva los otros 2 productos
    Cuando inicia el checkout y continúa sin completar los datos
    Entonces se muestra el error "Error: First Name is required"
    Y permanece en el paso de información del comprador

  # UI-CHK-02 a UI-CHK-04
  Esquema del escenario: Checkout con un dato obligatorio faltante
    Dado que tiene productos en el carrito
    Cuando inicia el checkout con nombre "<nombre>", apellido "<apellido>" y código postal "<codigo_postal>"
    Y pulsa continuar
    Entonces se muestra el error "<mensaje>"
    Y permanece en el paso de información del comprador

    Ejemplos:
      | nombre | apellido | codigo_postal | mensaje                        |
      |        | QA       | 110111        | Error: First Name is required  |
      | Julian |          | 110111        | Error: Last Name is required   |
      | Julian | QA       |               | Error: Postal Code is required |

  # UI-CHK-08 · Comportamiento esperado no implementado (DEF-01)
  Escenario: No se permite comprar con el carrito vacío
    Dado que el carrito está vacío
    Cuando intenta iniciar el checkout
    Entonces el sistema no permite continuar
    Y se informa que el carrito está vacío
```

### 6.3 Ciclo de vida de una reserva (API)

```gherkin
# language: es
Característica: Ciclo de vida de una reserva en Restful Booker
  Como sistema cliente de la API
  Quiero crear, consultar, actualizar y eliminar reservas
  Para gestionar reservas de forma confiable

  Antecedentes:
    Dado que el servicio está disponible
    Y se obtuvo un token de autenticación válido

  # API-BK-01 a API-BK-09
  Escenario: Crear, consultar, actualizar y eliminar una reserva
    Cuando crea una reserva con datos válidos
    Entonces la respuesta tiene status 200 y cumple el esquema de creación
    Y los datos recibidos son iguales a los enviados
    Y se obtiene un "bookingid"
    Cuando consulta la reserva con ese "bookingid"
    Entonces la respuesta tiene status 200 y los datos coinciden con los creados
    Cuando actualiza el nombre, el precio total y las necesidades adicionales
    Entonces la respuesta tiene status 200 y refleja los cambios
    Y al consultarla de nuevo los cambios persisten y los demás campos se conservan
    Cuando elimina la reserva
    Entonces la respuesta tiene el status de éxito definido por la API
    Y al consultarla de nuevo la respuesta tiene status 404
    Y cada respuesta llega dentro del tiempo máximo configurado

  # API-NEG-01, API-NEG-02
  Esquema del escenario: Operaciones protegidas sin token
    Dado que existe una reserva creada
    Cuando intenta <operacion> la reserva sin token
    Entonces la respuesta tiene status 403
    Y la reserva <estado>

    Ejemplos:
      | operacion  | estado                         |
      | actualizar | conserva sus datos originales  |
      | eliminar   | sigue existiendo               |

  # API-NEG-03
  Escenario: Consultar una reserva inexistente
    Cuando consulta una reserva con un id que no existe
    Entonces la respuesta tiene status 404

  # API-NEG-04
  Escenario: Crear una reserva con un campo obligatorio faltante
    Cuando crea una reserva sin el campo "firstname"
    Entonces el request es rechazado
    Y no se genera un "bookingid"
```

### 6.4 Rendimiento

```gherkin
# language: es
Característica: Capacidad del endpoint de consulta de reservas

  # PERF-01
  Escenario: GET /booking soporta 10 usuarios concurrentes
    Dado que el servidor fue precalentado con una petición previa
    Cuando 10 usuarios virtuales consultan "/booking" durante 2 minutos tras un ramp-up de 30 segundos
    Entonces el percentil 90 del tiempo de respuesta es menor a 1,5 segundos
    Y el percentil 95 del tiempo de respuesta es menor a 2 segundos
    Y el porcentaje de errores es menor al 1 %
```

### 6.5 ¿Por qué no se automatizó con Cucumber?

- **El enunciado no lo exige.** Los criterios de evaluación se centran en la selección dinámica, la fórmula, las esperas explícitas y el CRUD, que ya están cubiertos.
- **Riesgo de compatibilidad.** Cypress 16 eliminó `Cypress.env()`, API de la que dependían versiones del preprocesador de Cucumber para Cypress; integrarlo implicaba un riesgo técnico sin aumentar la cobertura.
- **Legibilidad de la lógica.** La selección dinámica por precio y la validación en centavos quedan más claras en un solo spec que repartidas en *step definitions*.
- **Mismo valor de comunicación.** Los escenarios Gherkin de esta sección ya cumplen la función de especificación compartida con negocio.

En un proyecto real, con participación de negocio en la definición de criterios de aceptación, se propone automatizar estos `.feature` con Cucumber (ver conclusiones).
