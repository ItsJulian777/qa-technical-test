# Feedback y conclusiones

## 1. ¿Cuál fue el principal riesgo identificado?

Se distinguen dos momentos: el riesgo **priorizado en la planeación** y el riesgo que **se materializó durante la ejecución**.

**Riesgo priorizado: cálculo incorrecto de los montos del checkout (R1).**
En la estrategia se definió como el riesgo principal porque un error en lo que se cobra impacta directamente al cliente y al negocio. Por eso el Flujo 1 valida con una fórmula en código, trabajando en centavos para evitar errores de punto flotante, que el subtotal sea la suma de los productos seleccionados y que `Subtotal + Impuesto = Total`. **Resultado:** el riesgo se verificó y no se materializó; los montos son correctos.

**Riesgo materializado: falta de validación de entrada, con riesgo para la integridad de los datos.**
Es el patrón más importante de los hallazgos:

- La API acepta datos inválidos con éxito aparente: un precio no numérico se guarda como `null` (DEF-08), precios negativos (DEF-10) y fechas de salida anteriores a las de entrada (DEF-09).
- Ante un campo obligatorio faltante, responde con un error 500 en lugar de rechazar el request con un 400 (DEF-07).
- En la UI, se puede completar una compra con el carrito vacío (DEF-01) y el código postal no tiene validación de formato (DEF-02).

El más grave es **DEF-08**, porque es una corrupción silenciosa: el cliente recibe una respuesta exitosa y el problema solo aparece después, en procesos como facturación o reportes.

## 2. ¿Qué pruebas considera prioritarias para una regresión?

| Prioridad | Pruebas | Motivo | Frecuencia |
|---|---|---|---|
| 1 | Smoke: SauceDemo carga y `GET /ping` responde | Si fallan, no tiene sentido ejecutar el resto | Cada commit |
| 1 | Flujo 1: compra con validación de montos | Cubre el riesgo principal (R1) y el flujo que genera ingresos | Cada commit / PR |
| 1 | Ciclo de vida de la reserva (CRUD API) | Es la funcionalidad central del servicio; es rápida y estable | Cada commit / PR |
| 2 | Flujo 2: carrito y validación de datos obligatorios | Integridad del carrito y reglas del checkout | Cada commit / PR |
| 2 | Negativos de API: operaciones sin token, id inexistente | Protegen la seguridad y el manejo de errores | Cada commit / PR |
| 3 | Prueba de carga de `GET /booking` | Detecta degradación del rendimiento; es más lenta y depende de un servicio externo | Diaria o antes de cada release |

El criterio es poner primero lo que protege el dinero, los datos y la seguridad, y que además sea rápido y estable, para dar feedback en minutos. La prueba de carga es valiosa, pero tarda más y es sensible al ambiente, por eso conviene una ejecución programada en lugar de por cada commit.

## 3. ¿Qué pruebas adicionales automatizaría?

1. **Pruebas de regresión de los defectos encontrados.** Un test por cada hallazgo (carrito vacío, 500 ante payload incompleto, precio no numérico, fechas invertidas, precio negativo, login inválido con 200). Mientras el defecto esté abierto, el test se marca como pendiente (`it.skip`) con la referencia al hallazgo; cuando se corrija, se activa y evita que el defecto vuelva a aparecer.
2. **Negativos de login** (credenciales inválidas, usuario bloqueado, campos vacíos) y **acceso a páginas internas sin sesión**.
3. **Usuarios especiales de SauceDemo:** `problem_user` (errores visuales y funcionales) y `performance_glitch_user` (lentitud), que permiten probar la robustez de las pruebas y de la app.
4. **Los demás ordenamientos del catálogo** y la **persistencia del carrito** al recargar la página.
5. **Pruebas de contrato** para todos los endpoints de la API, incluidos `PATCH` y los filtros de búsqueda de `GET /booking`.
6. **Accesibilidad** con `cypress-axe` en las páginas principales.
7. **Rendimiento ampliado:** pruebas de estrés (aumentar usuarios hasta encontrar el punto de quiebre), de picos y de resistencia (mayor duración), y carga sobre los endpoints de escritura (`POST`, `PUT`).
8. **Cross-browser** (Chrome, Firefox, Edge) en un job programado.

## 4. ¿Qué oportunidades de mejora identifica en la solución desarrollada?

| Mejora | Situación actual | Propuesta |
|---|---|---|
| Protección de la rama `main` | GitHub permite fusionar un PR aunque el pipeline falle | *Ruleset* que exija que pasen los checks (y una revisión) antes de fusionar. Convierte el pipeline en un *quality gate* que bloquea, no solo informa |
| Manejo de credenciales | Las credenciales de demo de la API están en `cypress.config.js` | Moverlas a los secretos de GitHub y leerlas como variables `CYPRESS_apiUser` / `CYPRESS_apiPassword` |
| Herramienta para API | Cypress ejecuta un navegador aunque las pruebas de API no lo necesitan | Evaluar Playwright `request` o una herramienta dedicada si la suite de API crece |
| BDD | Los escenarios están en Gherkin solo como documentación | Automatizarlos con Cucumber si negocio participa en la definición de los criterios de aceptación |
| Velocidad de la suite UI | Cada test hace login por la interfaz | Usar `cy.session` para reutilizar la sesión y paralelizar specs en CI |
| Calidad del código | Sin linter ni tipado | ESLint + Prettier en el pipeline y migración a TypeScript para detectar errores antes de ejecutar |
| Reportes | Los reportes se descargan como artefactos | Publicarlos en GitHub Pages y guardar el histórico de rendimiento (k6 → InfluxDB / Grafana) para ver tendencias |
| Frecuencia de la prueba de carga | Se ejecuta en cada push | Ejecutarla de forma programada o solo en `main` / releases, para no generar carga innecesaria sobre un servicio público |

## 5. Si estas pruebas fueran llevadas a un proyecto real, ¿qué mejoraría de la estrategia propuesta?

1. **Ambiente de pruebas controlado.** En lugar de servicios públicos y compartidos, un ambiente propio con datos conocidos y reiniciables. Elimina la principal fuente de inestabilidad (datos modificados por terceros, *cold starts*) y permite que los resultados de rendimiento sean comparables entre ejecuciones.
2. **Requerimientos y criterios de aceptación desde el inicio (shift-left).** Varios hallazgos (código postal, fechas, precios) quedaron como "comportamiento esperado según criterio" porque no había reglas definidas. En un proyecto real se acordarían con negocio antes de desarrollar, idealmente en Gherkin.
3. **Pirámide de pruebas.** Más pruebas unitarias y de API, y menos de UI, reservando la UI para los flujos críticos de extremo a extremo. Las pruebas de API son más rápidas y estables y detectan antes la mayoría de los defectos encontrados (todos los de validación de entrada).
4. **SLAs de rendimiento acordados.** Los umbrales usados (P95 < 2 s, errores < 1 %) fueron una propuesta razonable, pero en un proyecto real deben salir de objetivos de negocio y de una línea base medida, y validarse contra la carga real esperada en producción.
5. **Pipeline como quality gate.** Protección de ramas, pruebas obligatorias en cada PR, ejecución programada de pruebas más pesadas (carga, cross-browser) y notificaciones al equipo cuando fallan.
6. **Gestión de defectos y trazabilidad.** Registrar los hallazgos en una herramienta (Jira, Azure DevOps), vinculados a los casos y a los tests automatizados, con métricas como densidad de defectos, tasa de escape a producción y estabilidad (*flakiness*) de las pruebas.
7. **Regresión basada en riesgo y en el impacto de los cambios.** Seleccionar qué pruebas ejecutar según los componentes modificados, en lugar de ejecutar siempre todo, a medida que la suite crece.

## Lecciones aprendidas

- **Validar las versiones de las herramientas.** Cypress 16 eliminó `Cypress.env()` y la suite de API falló al arrancar. Se migró a `Cypress.expose()` (valores públicos) y `cy.env()` (valores sensibles), lo que además mejoró la separación entre configuración y secretos. Lección: revisar las notas de versión y fijar versiones en el proyecto y en el pipeline (por ejemplo, k6 2.4.0 en local y en CI).
- **Separar "lo que hace" de "lo que debería hacer".** La suite automatizada valida el comportamiento documentado de la API (por ejemplo, DELETE responde 201) para que el pipeline no falle por decisiones de diseño conocidas, y las desviaciones del estándar se reportan como hallazgos. Así el pipeline mide regresiones y el reporte de hallazgos mide calidad.
- **Definir los criterios antes de medir.** Los thresholds de k6 se definieron antes de ejecutar, lo que permitió responder de forma objetiva si el endpoint soporta la carga, en lugar de interpretar los números después.
- **La exploración complementa la automatización.** Los hallazgos más relevantes (DEF-07 a DEF-11) salieron de pruebas exploratorias con datos límite, no de los flujos felices. Automatizar no reemplaza pensar en cómo se puede romper el sistema.

## Visión de escalabilidad

La estructura actual (Page Object Model, cliente de API por endpoint, builders de datos, esquemas JSON y fixtures) permite agregar nuevas páginas, endpoints y casos sin modificar los existentes. Para escalar a un equipo y a un producto más grande, los siguientes pasos serían: paralelizar la ejecución en CI, separar las suites por dominio y por nivel (smoke, regresión, completa), incorporar pruebas de contrato entre servicios y centralizar los resultados (funcionales y de rendimiento) en un dashboard con histórico.
