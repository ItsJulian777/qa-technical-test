# Estrategia de pruebas

> Documento breve que resume el criterio con el que se abordó la prueba técnica.

## 1. Alcance

**Dentro del alcance**

| Sistema | Funcionalidad | Tipo de prueba |
|---|---|---|
| SauceDemo (UI) | Login, catálogo y ordenamiento, carrito, checkout (información, resumen, confirmación) | Funcional E2E automatizada |
| Restful Booker (API) | Autenticación (`POST /auth`) y ciclo de vida de una reserva: `POST`, `GET`, `PUT`, `DELETE /booking` | Funcional / contrato automatizada |
| Restful Booker (API) | `GET /booking` bajo carga | Rendimiento (carga) |
| Repositorio | Ejecución automática de las suites en push y pull request | CI/CD |

**Fuera del alcance**

- Usuarios alternativos de SauceDemo (`locked_out_user`, `problem_user`, `performance_glitch_user`, etc.), salvo como caso negativo de login.
- Pruebas cross-browser y mobile (se ejecuta en Chrome / Electron).
- Pruebas de seguridad, accesibilidad y usabilidad.
- Pruebas de estrés, picos o resistencia (solo la carga definida: 10 VUs).
- Endpoints de Restful Booker que no forman parte del ciclo de vida (`PATCH`, filtros de búsqueda), salvo como pruebas adicionales.

## 2. Objetivo de las pruebas

1. Verificar que un usuario estándar puede completar una compra y que **los montos del checkout son correctos** (`Subtotal + Impuesto = Total`).
2. Verificar que el carrito refleja correctamente lo agregado y lo eliminado, y que el checkout **no permite avanzar sin datos obligatorios**.
3. Verificar que la API mantiene la **integridad del ciclo de vida de una reserva**: lo creado se puede consultar, actualizar y eliminar, y los datos enviados coinciden con los recibidos.
4. Medir si `GET /booking` **soporta 10 usuarios concurrentes** dentro de umbrales definidos antes de la ejecución.
5. Dejar las pruebas **integradas en un pipeline** que indique automáticamente si el build es exitoso o fallido.

## 3. Tipos de prueba considerados

| Tipo | Dónde se aplica |
|---|---|
| Funcional E2E (UI) | Flujos 1 y 2 de SauceDemo |
| Pruebas de negocio | Cálculo de subtotal, impuesto y total; producto eliminado según precio |
| Negativas | Checkout sin datos, login inválido, API sin token, reserva inexistente, payload inválido |
| API / contrato | Status code, esquema JSON, campos obligatorios, datos enviados vs. recibidos |
| Rendimiento (carga) | `GET /booking`, 10 VUs, ramp-up 30 s, 2 min |
| Smoke | Disponibilidad de SauceDemo y health check de Restful Booker (`GET /ping`) |
| Regresión | El conjunto automatizado completo, ejecutado en cada push / PR |

## 4. Riesgos identificados

Escala: **Probabilidad** e **Impacto** de 1 (bajo) a 3 (alto). **Nivel = P × I**.

| ID | Riesgo | P | I | Nivel | Mitigación |
|---|---|---|---|---|---|
| R1 | Cálculo incorrecto de impuesto o total en el checkout (impacto económico directo) | 2 | 3 | **6** | Validación por fórmula en código, comparando en centavos para evitar errores de punto flotante |
| R2 | Pruebas frágiles por depender de nombres o posiciones fijas de productos | 3 | 2 | **6** | Selección dinámica leyendo y comparando los precios del DOM |
| R3 | Ambiente público compartido: Restful Booker puede ser modificado por terceros o reiniciarse | 3 | 2 | **6** | Cada prueba crea sus propios datos, usa el `bookingid` dinámico y limpia al final |
| R4 | *Cold start* del servidor de Restful Booker (Heroku) que distorsiona latencias | 3 | 2 | **6** | Warm-up antes de medir; umbrales de tiempo razonables en pruebas funcionales |
| R5 | Pruebas inestables (flaky) por tiempos de carga variables | 2 | 2 | 4 | Esperas explícitas mediante el reintento de aserciones de Cypress; prohibido `cy.wait(ms)` |
| R6 | Dependencia entre pruebas (estado de carrito o sesión heredado) | 2 | 2 | 4 | Login y limpieza de estado en `beforeEach`; cada test es autónomo |
| R7 | Validaciones de checkout débiles (permite avanzar con datos inválidos o carrito vacío) | 2 | 2 | 4 | Casos negativos específicos; los comportamientos inesperados se reportan como hallazgos |
| R8 | La API no cumple convenciones REST (códigos de estado no estándar) | 3 | 1 | 3 | Se valida el comportamiento real documentado y se reporta la desviación como hallazgo |
| R9 | Resultados de rendimiento no representativos (infraestructura gratuita, red del runner de CI) | 3 | 1 | 3 | Ejecutar también en local, documentar el ambiente e interpretar los resultados con ese contexto |

**Riesgo principal:** R1. Un error en los montos cobrados afecta directamente al cliente y al negocio, por lo que la validación matemática del checkout es la prueba de mayor valor.

## 5. Priorización

| Prioridad | Qué | Por qué |
|---|---|---|
| **P1 – Crítica** | Flujo de compra completo con validación de montos (Flujo 1); ciclo CRUD de la reserva | Son los flujos de negocio principales y cubren el riesgo R1 |
| **P2 – Alta** | Carrito: contador, eliminación por precio, validación de datos obligatorios (Flujo 2); validaciones negativas de API (sin token, id inexistente) | Protegen la integridad de los datos y las reglas de negocio |
| **P3 – Media** | Prueba de carga de `GET /booking`; ordenamiento del catálogo | Aportan información sobre capacidad y experiencia, pero no bloquean la compra |
| **P4 – Baja** | Casos adicionales (otros ordenamientos, `PATCH`, filtros) | Se documentan como mejoras futuras |

## 6. Herramientas seleccionadas

| Herramienta | Uso | Justificación |
|---|---|---|
| **Cypress** (JavaScript) | UI y API | Espera automática y reintento de aserciones (elimina la necesidad de *sleeps*), capturas en fallos y `cy.request` para API. Un solo runner y un solo lenguaje para ambas suites dentro del mismo repositorio |
| **mochawesome** | Reportes UI / API | Reportes HTML legibles que se publican como artefactos del pipeline |
| **ajv** / esquemas JSON | Validación de estructura de la API | Valida el contrato de la respuesta, no solo campos sueltos |
| **GitHub Actions** | CI/CD | Integración nativa con el repositorio, triggers de push y PR, publicación de artefactos |
| **k6** | Rendimiento | Scripts en JavaScript versionados junto al resto del código; `stages` para modelar ramp-up y duración; percentiles P90/P95 nativos; `thresholds` que definen de antemano el criterio de aceptación y hacen fallar el pipeline si no se cumplen; binario liviano para CI. Cypress no es apto para carga (un navegador por prueba, ejecución secuencial) |

## 7. Estrategia de automatización

- **Patrón Page Object Model:** los selectores y acciones de cada página viven en `ui/pages/`; los specs solo describen el flujo y las aserciones.
- **Selectores estables:** se usan los atributos `data-test` que expone SauceDemo, nunca clases CSS o posiciones.
- **Selección dinámica:** los productos se eligen leyendo todos los precios del catálogo y calculando el mínimo, el máximo, etc., sin depender del orden ni de los nombres.
- **Lógica de negocio en código:** los montos se convierten a número y se validan con fórmulas (`subtotal + impuesto = total`, `subtotal = Σ precios de los productos agregados`).
- **Esperas explícitas:** solo aserciones con reintento automático (`should`); `cy.wait(<milisegundos>)` está prohibido.
- **Independencia:** cada test hace su propio login y limpia el estado; ninguno depende del resultado de otro.
- **API dinámica y con teardown:** el `bookingid` del `POST` se reutiliza en las operaciones siguientes, y la reserva se elimina al finalizar aunque la prueba falle.
- **Datos de prueba** centralizados en `ui/fixtures/` y en builders de payloads para la API.
- **Configuración** (URLs, credenciales de prueba) en `cypress.config.js` / variables de entorno, no escrita en los tests.

## 8. Criterios de entrada y salida

**Entrada**

- SauceDemo y Restful Booker disponibles (smoke test y `GET /ping` responden correctamente).
- Credenciales de prueba vigentes (`standard_user` y el usuario de autenticación de la API).
- Dependencias del proyecto instaladas y Node.js disponible.
- Casos de prueba diseñados y priorizados.

**Salida**

- El 100 % de los casos P1 y P2 automatizados y en verde.
- Ningún defecto de severidad crítica o alta abierto sin documentar.
- Prueba de carga ejecutada y analizada contra los umbrales definidos.
- Pipeline ejecutándose en push / PR, con reportes publicados como artefactos y evidencia de una ejecución exitosa y una fallida.
- Hallazgos documentados y README actualizado.
