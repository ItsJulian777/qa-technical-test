const { defineConfig } = require('cypress');

module.exports = defineConfig({
  // Un JSON de mochawesome por spec; luego se unen y se genera el HTML (npm run report)
  reporter: 'mochawesome',
  reporterOptions: {
    reportDir: 'reports/mochawesome',
    overwrite: false,
    html: false,
    json: true,
  },
  screenshotsFolder: 'reports/screenshots',
  e2e: {
    baseUrl: 'https://www.saucedemo.com',
    // UI y API conviven en el mismo repo y con el mismo runner
    specPattern: ['ui/e2e/**/*.cy.js', 'api/tests/**/*.cy.js'],
    supportFile: 'ui/support/e2e.js',
    fixturesFolder: 'ui/fixtures',
    // Tiempo máximo que Cypress reintenta cada comando/aserción (reemplaza a los sleeps)
    defaultCommandTimeout: 10000,
    screenshotOnRunFailure: true,
    video: false,
  },
  // Valores públicos (no sensibles): se leen de forma síncrona con Cypress.expose()
  expose: {
    apiUrl: 'https://restful-booker.herokuapp.com',
    // Umbral de tiempo de respuesta por request (ms). Tolerante al cold start de Heroku.
    apiMaxResponseTime: 3000,
  },
  // Valores sensibles: se leen con el comando cy.env() y no se imprimen en los logs.
  // Son las credenciales públicas de demo de Restful Booker; en un proyecto real vendrían
  // de variables de entorno / secretos del pipeline (CYPRESS_apiUser, CYPRESS_apiPassword).
  env: {
    apiUser: 'admin',
    apiPassword: 'password123',
  },
});
