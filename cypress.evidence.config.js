/**
 * Configuración para GENERAR LAS EVIDENCIAS (capturas) del proyecto.
 * No forma parte de la suite de regresión ni del pipeline.
 *
 * Ejecución:  npm run evidencias
 * Las capturas se copian a documentation/evidencias/<nombre>.png
 */
const { defineConfig } = require('cypress');
const fs = require('fs');
const path = require('path');
const base = require('./cypress.config.js');

const EVIDENCE_DIR = path.join(__dirname, 'documentation', 'evidencias');

module.exports = defineConfig({
  expose: base.expose,
  env: base.env,
  reporter: 'spec',
  video: false,
  // Carpeta temporal: Cypress la limpia antes de cada ejecución (no toca documentation/evidencias)
  screenshotsFolder: 'reports/evidence-tmp',
  e2e: {
    ...base.e2e,
    specPattern: 'ui/evidence/**/*.cy.js',
    // Mismo tamaño que la ventana headless: las capturas no se escalan ni se recortan
    viewportWidth: 1280,
    viewportHeight: 720,
    setupNodeEvents(on) {
      // Cada captura se copia a documentation/evidencias con el nombre indicado en cy.screenshot()
      on('after:screenshot', (details) => {
        // Solo las capturas con nombre explícito son evidencias (se ignoran las automáticas de fallos)
        if (!details.name) return { path: details.path };
        fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
        const destination = path.join(EVIDENCE_DIR, `${details.name}.png`);
        fs.copyFileSync(details.path, destination);
        console.log(`Evidencia guardada: ${path.relative(__dirname, destination)}`);
        return { path: details.path };
      });
    },
  },
});
