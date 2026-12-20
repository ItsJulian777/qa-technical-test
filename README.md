# QA Technical Test – Automatización UI, API, rendimiento y CI/CD

[![QA Tests](https://github.com/ItsJulian777/qa-technical-test/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ItsJulian777/qa-technical-test/actions/workflows/ci.yml)

Solución de la prueba técnica de aseguramiento de la calidad. En un único repositorio conviven:

- **Automatización UI** sobre [SauceDemo](https://www.saucedemo.com): flujo de compra con validación de montos y flujo de carrito con validaciones.
- **Automatización API** sobre [Restful Booker](https://restful-booker.herokuapp.com/apidoc/index.html): ciclo de vida completo de una reserva y manejo de errores.
- **Prueba de rendimiento** sobre `GET /booking` con 10 usuarios virtuales.
- **Pipeline CI/CD** en GitHub Actions que ejecuta todo en cada push y pull request y publica los reportes.
- **Documentación**: estrategia, casos de prueba (incluidos escenarios en Gherkin), resultados de rendimiento, reporte de hallazgos y conclusiones.

---

## Contenido

1. [Herramientas utilizadas](#herramientas-utilizadas)
2. [Estructura del repositorio](#estructura-del-repositorio)
3. [Requisitos](#requisitos)
4. [Instalación](#instalación)
5. [Configuración](#configuración)
6. [Ejecución](#ejecución)
7. [Generación de reportes](#generación-de-reportes)
8. [Resultados](#resultados)
9. [Decisiones técnicas relevantes](#decisiones-técnicas-relevantes)
10. [Documentación](#documentación)

---

## Herramientas utilizadas

| Herramienta | Versión | Uso | Por qué |
|---|---|---|---|
| **Cypress** | 16.x | Pruebas UI y API | Reintento automático de aserciones (elimina los *sleeps*), capturas en fallos y `cy.request` para API. Un solo runner y un solo lenguaje para ambas suites |
| **ajv** | 8.x | Validación de esquemas JSON | Valida el contrato completo de la respuesta (tipos, obligatorios, formato), no solo campos sueltos |
| **mochawesome** | 8.x | Reportes de Cypress | Reporte HTML con gráficas, que se publica como artefacto del pipeline |
| **k6** | 2.4.0 | Prueba de carga | Scripts en JavaScript versionados con el código, P90/P95 nativos y *thresholds* que definen el criterio de aceptación antes de ejecutar y hacen fallar el pipeline si no se cumplen |
| **GitHub Actions** | — | CI/CD | Integración nativa con el repositorio, triggers de push y PR, publicación de artefactos y resumen por ejecución |
| **Node.js** | 18+ (probado con 24) | Entorno de ejecución | Requerido por Cypress y por el script de exploración |

---

## Estructura del repositorio

```
qa-technical-test/
├── ui/                          # Automatización UI (SauceDemo)
│   ├── e2e/                     # Specs: smoke, flujo 1 (compra), flujo 2 (carrito)
│   ├── pages/                   # Page Objects + componente del header
│   ├── support/                 # Comando cy.loginAs y configuración de soporte
│   ├── utils/money.js           # Conversión de montos a centavos
│   └── fixtures/                # Datos de prueba (usuarios, checkout)
├── api/                         # Automatización API (Restful Booker)
│   ├── tests/                   # Spec del ciclo de vida y manejo de errores
│   ├── support/                 # Cliente de la API, builder de reservas, validador de esquemas
│   ├── schemas/                 # Esquemas JSON del contrato
│   └── exploratory/             # Script de exploración usado para confirmar hallazgos
├── performance/                 # Script de k6
├── pipeline/ci.yml              # Copia de referencia del workflow
├── .github/workflows/ci.yml     # Workflow que ejecuta GitHub Actions
├── documentation/               # Estrategia, casos, resultados, hallazgos, conclusiones y evidencias
├── reports/                     # Reportes generados (no se versionan)
└── cypress.config.js
```

---

## Requisitos

- **Node.js 18 o superior** y npm.
- **Git**.
- **k6** (solo para la prueba de rendimiento). Instalación en Windows: `winget install k6 --source winget`. Otras plataformas: [guía oficial de instalación](https://grafana.com/docs/k6/latest/set-up/install-k6/).
- **Google Chrome** (opcional en local; es el navegador que usa el pipeline).
- Acceso a internet: las pruebas se ejecutan contra los servicios públicos de SauceDemo y Restful Booker.

---

## Instalación

```bash
git clone https://github.com/ItsJulian777/qa-technical-test.git
cd qa-technical-test
npm ci
```

`npm ci` instala las versiones exactas de `package-lock.json` (Cypress, ajv y mochawesome). k6 se instala aparte, ya que no es un paquete de npm.

---

## Configuración

Toda la configuración está en `cypress.config.js`, separada según el tipo de dato:

| Bloque | Contenido | Cómo se lee |
|---|---|---|
| `e2e` | `baseUrl` de SauceDemo, patrón de specs (UI + API), timeouts | Configuración de Cypress |
| `expose` | Valores públicos: `apiUrl`, `apiMaxResponseTime` (umbral de tiempo de respuesta, 3000 ms) | `Cypress.expose('apiUrl')`, síncrono |
| `env` | Valores sensibles: `apiUser`, `apiPassword` | `cy.env(['apiUser', 'apiPassword'])`, no se imprimen en los logs |

Las credenciales incluidas son las públicas de demo de Restful Booker. En un entorno real se definirían como secretos y variables de entorno:

```bash
CYPRESS_apiUser=usuario CYPRESS_apiPassword=clave npm test
```

La prueba de k6 acepta una URL alternativa con `-e BASE_URL=...`.

---

## Ejecución

### Pruebas UI

```bash
npm run test:ui
```

Ejecuta los specs de `ui/e2e/`: smoke, Flujo 1 (compra) y Flujo 2 (carrito, más los casos parametrizados del checkout).

### Pruebas API

```bash
npm run test:api
```

Ejecuta el ciclo de vida de la reserva (POST → GET → PUT → GET → DELETE → GET) y los 4 casos de manejo de errores.

### UI + API juntas

```bash
npm test           # limpia reportes anteriores y ejecuta todo (Electron)
npm run test:ci    # igual, pero en Chrome (lo que usa el pipeline)
```

### Modo interactivo

```bash
npm run cy:open
```

Permite ver cada paso en el navegador. Es la forma recomendada para entender o depurar un flujo.

### Prueba de rendimiento

```bash
npm run perf
```

Ejecuta `performance/get-bookings.load.js`: warm-up, ramp-up de 30 s a 10 usuarios virtuales y 2 min de carga sostenida (≈ 2 min 30 s en total). Al finalizar muestra el resumen en consola, indicando si se cumplió cada threshold.

### Script de exploración de la API

```bash
node api/exploratory/explorar-hallazgos.mjs
```

No forma parte de la suite. Reproduce los comportamientos sospechosos de la API y muestra request y response de cada uno; se usó para confirmar los hallazgos. Elimina las reservas que crea.

### Generación de evidencias

```bash
npm test && npm run report && npm run perf   # genera los reportes locales
npm run evidencias                           # toma las capturas
```

Usa `cypress.evidence.config.js` y el spec `ui/evidence/evidencias.cy.js` (no forman parte de la regresión ni del pipeline). Captura las páginas del pipeline en GitHub, los reportes locales y la reproducción de los hallazgos de UI, y las guarda en `documentation/evidencias/`.

### Pipeline

El workflow `.github/workflows/ci.yml` se ejecuta automáticamente en:

- **push** a cualquier rama
- **pull request**
- **manual**, desde la pestaña *Actions* (*Run workflow*)

Tiene dos jobs en paralelo:

| Job | Pasos |
|---|---|
| **Cypress - UI y API** | Checkout → instalar Node → `npm ci` → `npm run test:ci` → generar reporte → publicar artefacto → resumen |
| **k6 - Rendimiento GET /booking** | Checkout → instalar k6 2.4.0 → ejecutar la prueba de carga → publicar artefacto → resumen con métricas |

Los reportes se generan y publican **aunque las pruebas fallen** (`if: always()`). Cada job escribe un resumen en la página de la ejecución indicando si fue **exitoso** o **fallido**, con la tabla de resultados.

---

## Generación de reportes

| Reporte | Cómo se genera | Ubicación |
|---|---|---|
| HTML de Cypress (UI + API) | `npm test` y luego `npm run report` | `reports/html/index.html` |
| JSON consolidado de Cypress | `npm run report` | `reports/mochawesome-merged.json` |
| Capturas de fallos | Automático al fallar un test | `reports/screenshots/` |
| HTML de k6 | `npm run perf` | `reports/k6-summary.html` |
| JSON de k6 (todas las métricas) | `npm run perf` | `reports/k6-summary.json` |

En el pipeline, los reportes se publican como artefactos de cada ejecución (`reporte-cypress-N` y `reporte-k6-N`, retención de 14 días). Se descargan desde la sección *Artifacts* del resumen del run.

La carpeta `reports/` no se versiona; las evidencias que se conservan están en [`documentation/evidencias/`](documentation/evidencias/).

---

## Resultados

### Automatización UI y API

| Suite | Tests | Resultado |
|---|---|---|
| Smoke | 1 | ✅ |
| Flujo 1 – Compra con validación de montos | 1 | ✅ |
| Flujo 2 – Carrito y validaciones (incluye 3 casos parametrizados) | 4 | ✅ |
| API – Ciclo de vida y manejo de errores | 5 | ✅ |
| **Total** | **11** | **11 / 11** |

### Rendimiento (`GET /booking`, 10 VUs)

| Métrica | Resultado | Criterio |
|---|---|---|
| Tiempo promedio | 137 ms | — |
| P90 | 210 ms | < 1.500 ms ✅ |
| P95 | 216 ms | < 2.000 ms ✅ |
| Throughput | 7,8 req/s | — |
| Errores | 0 % | < 1 % ✅ |

**Conclusión:** el endpoint soporta adecuadamente la carga definida. Análisis completo, con alcance y limitaciones, en [03-resultados-rendimiento.md](documentation/03-resultados-rendimiento.md).

### Hallazgos

Se documentaron **11 hallazgos** (3 de severidad alta, 5 media y 3 baja). Los más relevantes:

| ID | Hallazgo | Severidad |
|---|---|---|
| DEF-01 | Se puede completar una compra con el carrito vacío | Alta |
| DEF-07 | Crear una reserva con campos faltantes provoca un error 500 | Alta |
| DEF-08 | Un `totalprice` no numérico se acepta y se guarda como `null` | Alta |

Detalle completo en [04-reporte-de-hallazgos.md](documentation/04-reporte-de-hallazgos.md).

### Evidencias

| Evidencia | Archivo |
|---|---|
| Pipeline exitoso | [01-pipeline-exitoso.png](documentation/evidencias/01-pipeline-exitoso.png) |
| Pull request con el pipeline fallido (pestaña *Checks*: Cypress ❌, k6 ✅) | [02-pr-pipeline-fallido.png](documentation/evidencias/02-pr-pipeline-fallido.png) |
| Resumen del run fallido (Cypress ❌, k6 ✅, reportes publicados igual) | [03-run-fallido.png](documentation/evidencias/03-run-fallido.png) |
| Reporte HTML de Cypress (UI + API) | [04-reporte-cypress.png](documentation/evidencias/04-reporte-cypress.png) |
| Reporte de k6 | [05-reporte-k6.png](documentation/evidencias/05-reporte-k6.png) |
| DEF-01: resumen y confirmación de una compra con carrito vacío | [DEF-01b-resumen-carrito-vacio.png](documentation/evidencias/DEF-01b-resumen-carrito-vacio.png) · [DEF-01-checkout-carrito-vacio.png](documentation/evidencias/DEF-01-checkout-carrito-vacio.png) |
| DEF-02: código postal inválido | [DEF-02-codigo-postal-invalido.png](documentation/evidencias/DEF-02-codigo-postal-invalido.png) |
| Log de exploración de la API | [exploracion-api.log](documentation/evidencias/exploracion-api.log) |

La ejecución fallida se provocó de forma intencional en el [pull request #1](https://github.com/ItsJulian777/qa-technical-test/pull/1) (rama `demo/pipeline-fallido`), cambiando una aserción del Flujo 2. Se dejó sin fusionar para conservar la evidencia. Ejecuciones de referencia: [run exitoso](https://github.com/ItsJulian777/qa-technical-test/actions/runs/50626486135) · [run fallido](https://github.com/ItsJulian777/qa-technical-test/actions/runs/50626962054).

Las capturas se generan automáticamente con Cypress (`npm run evidencias`, ver [`ui/evidence/evidencias.cy.js`](ui/evidence/evidencias.cy.js)), lo que las hace reproducibles.

---

## Decisiones técnicas relevantes

**Arquitectura**
- **Un solo runner para UI y API.** Cypress ejecuta ambas suites desde el mismo repositorio (`specPattern`), con un único lenguaje, una sola instalación y un solo reporte. Es la herramienta más simple que cubre todo lo pedido; para una suite de API grande se evaluaría una herramienta dedicada.
- **Page Object Model.** Los specs describen el negocio y las aserciones; los Page Objects concentran los selectores y las acciones. Un cambio de selector se corrige en un solo lugar.
- **Selectores `data-test`**, nunca clases CSS ni posiciones, por estabilidad.

**Automatización UI**
- **Selección dinámica por precio.** Se leen todos los productos con su precio y se calcula el mínimo y el máximo en código; nada depende de nombres, posiciones ni del orden visual. Además se valida que el ordenamiento *low to high* sea real.
- **Montos en centavos.** La fórmula `Subtotal + Impuesto = Total` se valida con enteros, porque en JavaScript `0.1 + 0.2 !== 0.3`.
- **Precios distintos en el Flujo 2.** SauceDemo tiene dos productos con el mismo precio; se eligen 3 productos con precios distintos para que "eliminar el de mayor precio" no sea ambiguo, y el más caro se identifica leyendo los precios del carrito (estado real de la app).
- **Cero esperas fijas.** No hay `cy.wait(ms)`: todas las esperas son explícitas mediante aserciones con reintento automático (`defaultCommandTimeout: 10000`).
- **Independencia.** Cada test hace su propio login; Cypress limpia cookies y `localStorage` entre tests, así que el carrito siempre arranca vacío.
- **Casos parametrizados** desde fixtures para los campos obligatorios del checkout.

**Automatización API**
- **`bookingid` dinámico** tomado del POST y reutilizado en GET, PUT y DELETE.
- **Teardown en `afterEach`**: la reserva se elimina aunque el test falle a mitad de camino. Cada test negativo crea su propia reserva.
- **Validación de contrato** con esquemas JSON (ajv), además de status, datos enviados vs. recibidos y tiempo de respuesta.
- **Separar lo que la API hace de lo que debería hacer.** La suite valida el comportamiento documentado (por ejemplo, DELETE responde 201) para que el pipeline detecte regresiones, y las desviaciones del estándar se reportan como hallazgos.
- **Secretos separados de la configuración pública** (`expose` vs. `env`), siguiendo el modelo de Cypress 16.

**Rendimiento**
- **Criterio de aceptación definido antes de ejecutar** mediante thresholds de k6.
- **Warm-up excluido de las métricas** (tag `endpoint`), para no medir el arranque en frío del servidor de Heroku.
- **30 s de ramp-up + 2 min sostenidos**, para medir dos minutos completos con la carga definida.
- **Think time de 1 s** para simular usuarios reales; no es una espera a la aplicación, sino el ritmo de la carga.

**Pipeline**
- **Jobs en paralelo**, para que la prueba de carga no retrase el feedback funcional.
- **Reportes siempre publicados** (`if: always()`), incluso cuando las pruebas fallan.
- **Versión de k6 fijada** (2.4.0) en local y en CI, para resultados comparables.

---

## Documentación

| Documento | Contenido |
|---|---|
| [01-estrategia-de-pruebas.md](documentation/01-estrategia-de-pruebas.md) | Alcance, objetivos, tipos de prueba, matriz de riesgos, priorización, herramientas, estrategia de automatización y criterios de entrada/salida |
| [02-casos-de-prueba.md](documentation/02-casos-de-prueba.md) | Datos de prueba, casos UI/API/rendimiento, priorización para automatización y escenarios en Gherkin |
| [03-resultados-rendimiento.md](documentation/03-resultados-rendimiento.md) | Diseño, métricas, análisis y respuesta formal sobre la carga |
| [04-reporte-de-hallazgos.md](documentation/04-reporte-de-hallazgos.md) | 11 defectos con pasos, resultado esperado/actual, severidad, evidencia y análisis general |
| [05-conclusiones.md](documentation/05-conclusiones.md) | Respuestas a las preguntas de feedback, lecciones aprendidas y visión de escalabilidad |

---

## Uso de herramientas de IA

Durante el desarrollo se utilizó un asistente de IA como apoyo para la planificación, la redacción de documentación y la generación de código. Toda la solución fue revisada, ejecutada y validada por el autor, que es responsable de su contenido.
