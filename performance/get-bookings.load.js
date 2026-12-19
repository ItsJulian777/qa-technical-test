/**
 * PERF-01 - Prueba de carga sobre GET /booking (Restful Booker)
 *
 * Configuración (enunciado 4.3.3):
 *   - 10 usuarios virtuales (VUs)
 *   - Ramp-up de 30 s (0 → 10 VUs)
 *   - 2 min de carga sostenida con 10 VUs (decisión: los 2 min se miden con la carga completa)
 *   - Warm-up previo en setup() para despertar el servidor de Heroku
 *
 * Ejecución:  npm run perf    (o: k6 run performance/get-bookings.load.js)
 * URL alterna: k6 run -e BASE_URL=https://otra-url performance/get-bookings.load.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

const BASE_URL = __ENV.BASE_URL || 'https://restful-booker.herokuapp.com';

// Pausa entre peticiones de cada usuario (think time).
// Decisión: simular usuarios reales. No es una espera a la aplicación (como Thread.sleep en UI),
// sino el ritmo de la carga. Throughput esperado ≈ VUs / (think time + latencia).
const THINK_TIME_SECONDS = 1;

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // ramp-up
    { duration: '2m', target: 10 },  // carga sostenida
  ],

  // Criterio de aceptación definido ANTES de ejecutar.
  // Se aplica solo a las peticiones medidas (tag endpoint=get_bookings), excluyendo el warm-up.
  // Si un threshold no se cumple, k6 termina con código de error (el pipeline queda en rojo).
  thresholds: {
    'http_req_duration{endpoint:get_bookings}': ['p(90)<1500', 'p(95)<2000'],
    'http_req_failed{endpoint:get_bookings}': ['rate<0.01'],
    checks: ['rate>0.99'],
  },

  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};

/** Warm-up: se ejecuta una sola vez antes de la carga y no forma parte de las métricas evaluadas. */
export function setup() {
  const ping = http.get(`${BASE_URL}/ping`, { tags: { endpoint: 'warmup' } });
  const warm = http.get(`${BASE_URL}/booking`, { tags: { endpoint: 'warmup' } });
  console.log(`Warm-up: /ping=${ping.status} (${ping.timings.duration.toFixed(0)} ms), /booking=${warm.status} (${warm.timings.duration.toFixed(0)} ms)`);
}

export default function () {
  const res = http.get(`${BASE_URL}/booking`, {
    headers: { Accept: 'application/json' },
    tags: { endpoint: 'get_bookings' },
  });

  let body = null;
  try {
    body = res.json();
  } catch (e) {
    body = null; // respuesta no JSON (p. ej. página de error): lo detectan los checks
  }

  check(res, {
    'status es 200': (r) => r.status === 200,
    'la respuesta es una lista': () => Array.isArray(body),
    'cada elemento tiene bookingid': () =>
      Array.isArray(body) && body.length > 0 && body.every((b) => typeof b.bookingid === 'number'),
  });

  sleep(THINK_TIME_SECONDS);
}

/** Genera los reportes al finalizar: HTML, JSON con todas las métricas y el resumen en consola. */
export function handleSummary(data) {
  return {
    'reports/k6-summary.html': htmlReport(data, { title: 'PERF-01 - GET /booking (10 VUs)' }),
    'reports/k6-summary.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}
