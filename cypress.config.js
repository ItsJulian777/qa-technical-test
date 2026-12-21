const { defineConfig } = require('cypress');

module.exports = defineConfig({
 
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
    
    defaultCommandTimeout: 10000,
    screenshotOnRunFailure: true,
    video: false,
  },
  
  expose: {
    apiUrl: 'https://restful-booker.herokuapp.com',
    
    apiMaxResponseTime: 3000,
  },
  
  // Son las credenciales públicas de demo de Restful Booker; en un proyecto real vendrían
  // de variables de entorno / secretos del pipeline (CYPRESS_apiUser, CYPRESS_apiPassword).
  env: {
    apiUser: 'admin',
    apiPassword: 'password123',
  },
});
