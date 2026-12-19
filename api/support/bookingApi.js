/**
 * Cliente de la API de Restful Booker.
 * failOnStatusCode: false → los tests validan el status explícitamente,
 * incluidos los casos negativos (403, 404, 500...).
 */
const baseUrl = () => Cypress.expose('apiUrl');

const jsonHeaders = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
};

const authHeaders = (token) => (token ? { Cookie: `token=${token}` } : {});

export const ping = () =>
  cy.request({ method: 'GET', url: `${baseUrl()}/ping`, failOnStatusCode: false });

const requestToken = (username, password) =>
  cy.request({
    method: 'POST',
    url: `${baseUrl()}/auth`,
    headers: jsonHeaders,
    body: { username, password },
    failOnStatusCode: false,
    log: false, // evita mostrar las credenciales en el log de Cypress
  });

/**
 * Obtiene un token. Sin argumentos usa las credenciales configuradas (cy.env, valores sensibles);
 * con argumentos permite probar credenciales inválidas.
 */
export const createToken = (username, password) => {
  if (username !== undefined) {
    return requestToken(username, password);
  }
  return cy
    .env(['apiUser', 'apiPassword'])
    .then(({ apiUser, apiPassword }) => requestToken(apiUser, apiPassword));
};

export const createBooking = (body) =>
  cy.request({
    method: 'POST',
    url: `${baseUrl()}/booking`,
    headers: jsonHeaders,
    body,
    failOnStatusCode: false,
  });

export const getBooking = (id) =>
  cy.request({
    method: 'GET',
    url: `${baseUrl()}/booking/${id}`,
    headers: { Accept: 'application/json' },
    failOnStatusCode: false,
  });

export const updateBooking = (id, body, token) =>
  cy.request({
    method: 'PUT',
    url: `${baseUrl()}/booking/${id}`,
    headers: { ...jsonHeaders, ...authHeaders(token) },
    body,
    failOnStatusCode: false,
  });

export const deleteBooking = (id, token) =>
  cy.request({
    method: 'DELETE',
    url: `${baseUrl()}/booking/${id}`,
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    failOnStatusCode: false,
  });

/** Valida que la respuesta llegó dentro del umbral configurado. */
export const expectResponseTime = (response, label) => {
  const max = Cypress.expose('apiMaxResponseTime');
  expect(response.duration, `${label}: tiempo de respuesta (${response.duration} ms) < ${max} ms`).to.be.lessThan(max);
};
