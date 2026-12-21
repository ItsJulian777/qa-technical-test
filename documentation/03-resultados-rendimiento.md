# Resultados de la prueba de rendimiento (PERF-01)

## 1. Diseño de la prueba

| Parámetro | Valor |
|---|---|
| Endpoint | `GET https://restful-booker.herokuapp.com/booking` |
| Herramienta | k6 v2.4.0 |
| Script | `performance/get-bookings.load.js` |
| Usuarios virtuales | 10 |
| Ramp-up | 30 s (0 → 10 VUs) |
| Duración con carga completa | 2 min (duración total: 2 min 30 s) |
| Think time | 1 s entre peticiones de cada usuario |
| Warm-up | `GET /ping` + `GET /booking` en `setup()`, excluidos de las métricas evaluadas |
| Checks por respuesta | Status 200 · el body es una lista · cada elemento tiene `bookingid` numérico |

**Decisiones de diseño**

- **Ramp-up + 2 min sostenidos:** el enunciado no aclara si los 2 minutos incluyen el ramp-up. Se eligió medir 2 minutos completos con los 10 usuarios activos, para que el comportamiento bajo la carga definida tenga una ventana de observación suficiente.
- **Think time de 1 s:** simula usuarios reales que no disparan peticiones de forma continua. No equivale a un `Thread.sleep()` para esperar a la aplicación, sino que define el ritmo de la carga. Sin pausa, la prueba se convertiría en una prueba de máximo throughput, que no es lo pedido.
- **Criterios de aceptación definidos antes de ejecutar** (thresholds de k6): P90 < 1,5 s · P95 < 2 s · errores < 1 % · checks > 99 %.

## 2. Ambiente de ejecución

| Dato | Valor |
|---|---|
| Fecha | 2026-12-19 |
| Origen de la carga | Equipo local, Windows 11 (red residencial, Colombia) |
| Servicio | Restful Booker, instancia pública en Heroku (compartida, sin SLA) |

## 3. Resultados

Métricas de las peticiones medidas (`endpoint:get_bookings`, sin warm-up):

| Métrica | Resultado | Criterio | Estado |
|---|---|---|---|
| Peticiones totales | 1.187 | — | — |
| Tiempo promedio de respuesta | **137 ms** | — | — |
| Mediana | 107 ms | — | — |
| Mínimo / máximo | 88 ms / 246 ms | — | — |
| **P90** | **210 ms** | < 1.500 ms | Cumple |
| **P95** | **216 ms** | < 2.000 ms | Cumple |
| **Throughput** | **7,8 peticiones/s** | — | — |
| **Porcentaje de errores** | **0,00 %** (0 de 1.187) | < 1 % | Cumple |
| Checks | 100 % (3.561 de 3.561) | > 99 % | Cumple |

Desglose del tiempo de respuesta:

| Fase | Promedio | P90 | P95 |
|---|---|---|---|
| Espera del servidor (`http_req_waiting`, TTFB) | 102 ms | 111 ms | 115 ms |
| Descarga de la respuesta (`http_req_receiving`) | 35 ms | 105 ms | 109 ms |

Warm-up: `/ping` respondió 201 en 149 ms y `/booking` 200 en 113 ms, por lo que el servidor ya estaba activo al iniciar la medición.

## 4. Análisis

**Throughput coherente con la carga.** Con 10 usuarios y 1 s de think time, el máximo teórico durante la fase sostenida es ≈ 10 / (1 + 0,137) ≈ 8,8 peticiones/s. Al promediar con los 30 s de ramp-up (en los que hay en promedio 5 usuarios), el valor esperado es ≈ 7,9 peticiones/s, prácticamente igual al medido (7,8). Esto confirma que **el servicio no fue el cuello de botella**: atendió todas las peticiones que la carga generó, sin acumular espera.

**Tiempo de procesamiento del servidor estable.** El TTFB se mantuvo en un rango estrecho (promedio 102 ms, P95 115 ms). No hay señales de degradación a medida que aumentan los usuarios ni durante los 2 minutos sostenidos: el servidor no muestra saturación.

**La variación viene de la descarga, no del servidor.** La diferencia entre la mediana (107 ms) y el P90 (210 ms) se explica casi por completo por el tiempo de descarga (`receiving`: P90 de 105 ms frente a una mediana de 2 ms). `GET /booking` devuelve **todas** las reservas existentes (≈ 10 KB por respuesta en esta ejecución), así que una parte de las respuestas tarda más en transferirse. Es una variación de red y tamaño de payload, no de capacidad del servicio.

**Sin errores.** 0 % de peticiones fallidas y 100 % de checks correctos: además de responder, el servicio devolvió siempre una lista válida.

## 5. Conclusión: ¿el endpoint soporta la carga definida?

**Sí.** `GET /booking` soporta adecuadamente la carga de 10 usuarios virtuales:

1. Cumple todos los criterios de aceptación definidos antes de la ejecución, con mucho margen: el P95 (216 ms) es casi 10 veces menor que el umbral de 2 s.
2. No presenta errores (0 de 1.187 peticiones).
3. El throughput alcanzó el valor teórico de la carga generada, lo que indica que el servicio no limitó el ritmo de las peticiones.
4. El tiempo de procesamiento del servidor se mantuvo estable durante toda la prueba, sin tendencia a crecer.

**Alcance y limitaciones de esta conclusión**

- La carga es **ligera** (≈ 9 peticiones/s en la fase sostenida). El resultado demuestra que el servicio soporta *esta* carga; no permite afirmar cuál es su capacidad máxima. Para eso harían falta pruebas de estrés (aumentar VUs hasta encontrar el punto de quiebre) y de resistencia (mayor duración).
- El tiempo de respuesta **depende de la cantidad de reservas**: como el endpoint no tiene paginación, la respuesta crece con los datos y los tiempos de descarga aumentarían. Es un riesgo de escalabilidad del diseño de la API.
- Restful Booker es un **ambiente público y compartido**: la carga de otros usuarios y los reinicios periódicos pueden alterar resultados en otras ejecuciones.
- La carga se generó desde **un único origen** (equipo local). Los resultados incluyen la latencia de esa red y no representan usuarios distribuidos geográficamente.

## 6. Segunda ejecución (verificación de consistencia)

La prueba se volvió a ejecutar el 2026-12-21 con la misma configuración, para comprobar que los resultados son reproducibles:

| Métrica | 1.ª ejecución (2026-12-19) | 2.ª ejecución (2026-12-21) |
|---|---|---|
| Peticiones medidas | 1.187 | 1.176 |
| Tiempo promedio | 137 ms | 150 ms |
| Mediana | 107 ms | 106 ms |
| P90 | 210 ms | 205 ms |
| P95 | 216 ms | 214 ms |
| Máximo | 246 ms | 6.103 ms |
| Throughput | 7,8 peticiones/s | 7,8 peticiones/s |
| Errores | 0 % | 0 % |
| Thresholds | Todos se cumplen | Todos se cumplen |

Los resultados son consistentes: los percentiles, el throughput y la ausencia de errores prácticamente no cambian. La diferencia está en un **pico aislado de 6,1 s** en la segunda ejecución, originado en el servidor (`http_req_waiting` máximo de 6.102 ms). Ese pico eleva el promedio, pero no afecta el P90 ni el P95. Esto muestra por qué los criterios de aceptación se definieron sobre percentiles y no sobre el promedio o el máximo, que son sensibles a valores atípicos; en un servicio de producción, un pico así merecería seguimiento en el monitoreo. La conclusión de la sección 5 se mantiene.

## 7. Evidencia

- Reporte HTML (2.ª ejecución): [`documentation/reportes/k6-summary.html`](reportes/k6-summary.html)
- Métricas completas (2.ª ejecución): [`documentation/reportes/k6-summary.json`](reportes/k6-summary.json)
- Captura del reporte de la 1.ª ejecución: [`documentation/evidencias/05-reporte-k6.png`](evidencias/05-reporte-k6.png)
