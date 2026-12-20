/**
 * Script de exploración (no forma parte de la suite automatizada).
 * Reproduce los comportamientos sospechosos de Restful Booker y muestra el request/response
 * de cada uno, para confirmar los hallazgos y usarlo como evidencia (log).
 *
 * Ejecución:  node api/exploratory/explorar-hallazgos.mjs
 * Requiere Node 18+ (fetch nativo).
 */
const BASE_URL = 'https://restful-booker.herokuapp.com';
const created = [];

const validBooking = () => ({
  firstname: 'Explorer',
  lastname: 'QA',
  totalprice: 100,
  depositpaid: true,
  bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
  additionalneeds: 'Breakfast',
});

async function call(id, title, method, path, { body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Cookie = `token=${token}`;

  const start = Date.now();
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ms = Date.now() - start;
  const text = await res.text();

  console.log('\n' + '='.repeat(80));
  console.log(`[${id}] ${title}`);
  console.log(`${method} ${path}`);
  if (body !== undefined) console.log(`Body enviado: ${JSON.stringify(body)}`);
  console.log(`→ Status: ${res.status} ${res.statusText} (${ms} ms)`);
  console.log(`→ Content-Type: ${res.headers.get('content-type')}`);
  console.log(`→ Body: ${text.length > 300 ? text.slice(0, 300) + '…' : text}`);

  let json = null;
  try { json = JSON.parse(text); } catch { /* no es JSON */ }
  if (json && json.bookingid) created.push(json.bookingid);
  return { status: res.status, json, text };
}

async function main() {
  console.log(`Exploración de Restful Booker - ${new Date().toISOString()}`);

  await call('H0', 'Warm-up / health check', 'GET', '/ping');

  const auth = await call('A1', 'Autenticación con credenciales válidas', 'POST', '/auth', {
    body: { username: 'admin', password: 'password123' },
  });
  const token = auth.json?.token;

  await call('A2', 'Autenticación con credenciales inválidas', 'POST', '/auth', {
    body: { username: 'admin', password: 'clave-incorrecta' },
  });

  await call('B1', 'Crear reserva válida (status de creación)', 'POST', '/booking', { body: validBooking() });

  const { firstname, ...withoutFirstname } = validBooking();
  await call('B2', 'Crear reserva sin campo obligatorio (firstname)', 'POST', '/booking', { body: withoutFirstname });

  await call('B3', 'Crear reserva con checkout ANTERIOR al checkin', 'POST', '/booking', {
    body: { ...validBooking(), bookingdates: { checkin: '2027-01-15', checkout: '2027-01-10' } },
  });

  await call('B4', 'Crear reserva con totalprice no numérico', 'POST', '/booking', {
    body: { ...validBooking(), totalprice: 'abc' },
  });

  await call('B5', 'Crear reserva con totalprice negativo', 'POST', '/booking', {
    body: { ...validBooking(), totalprice: -500 },
  });

  await call('B6', 'Crear reserva con body vacío', 'POST', '/booking', { body: {} });

  const del = await call('D0', 'Crear reserva para eliminar', 'POST', '/booking', { body: validBooking() });
  const delId = del.json?.bookingid;
  if (delId && token) {
    await call('D1', 'Eliminar reserva (status de DELETE)', 'DELETE', `/booking/${delId}`, { token });
    created.splice(created.indexOf(delId), 1);
    await call('D2', 'Consultar reserva eliminada (formato del 404)', 'GET', `/booking/${delId}`);
    await call('D3', 'Eliminar de nuevo una reserva ya eliminada', 'DELETE', `/booking/${delId}`, { token });
  }

  await call('N1', 'Consultar id inexistente', 'GET', '/booking/999999999');
  await call('N2', 'Actualizar sin token', 'PUT', '/booking/1', { body: validBooking() });

  // Limpieza: elimina todas las reservas que se hayan creado
  if (token) {
    for (const id of created) {
      await fetch(`${BASE_URL}/booking/${id}`, { method: 'DELETE', headers: { Cookie: `token=${token}` } });
    }
    console.log(`\nLimpieza: ${created.length} reserva(s) eliminada(s): ${created.join(', ') || 'ninguna'}`);
  }
}

main().catch((e) => {
  console.error('Error en la exploración:', e);
  process.exit(1);
});
