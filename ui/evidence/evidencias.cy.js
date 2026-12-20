/**
 * Genera las capturas de evidencia del proyecto (README y reporte de hallazgos).
 * Requisitos previos: haber ejecutado `npm test`, `npm run report` y `npm run perf`
 * para que existan los reportes locales.
 */
import InventoryPage from '../pages/InventoryPage';
import HeaderComponent from '../pages/HeaderComponent';
import CartPage from '../pages/CartPage';
import CheckoutPage from '../pages/CheckoutPage';

const REPO = 'https://github.com/ItsJulian777/qa-technical-test';
const RUN_EXITOSO = `${REPO}/actions/runs/50626486135`; // main · "docs: README del proyecto"
const RUN_FALLIDO = `${REPO}/actions/runs/50626962054`; // PR #1 · fallo intencional
// Pestaña Checks del PR #1 con el job de Cypress (pull_request) seleccionado
const PR_CHECKS = `${REPO}/pull/1/checks?check_run_id=156216942568`;

// Los errores de JavaScript de páginas externas (GitHub) no deben interrumpir las capturas
Cypress.on('uncaught:exception', () => false);

// Nota: se capturan las vistas públicas de GitHub (sin sesión iniciada). En esas vistas GitHub
// no muestra los job summaries, pero sí el estado del run, el resultado de cada job y los artefactos.
describe('Evidencias - Pipeline (GitHub Actions)', () => {
  it('01 - pipeline exitoso en main', () => {
    cy.visit(RUN_EXITOSO);
    cy.contains('Success', { timeout: 30000 }).should('be.visible');
    cy.contains('k6 - Rendimiento GET /booking', { timeout: 30000 }).should('be.visible');
    cy.contains('Cypress - UI y API').should('be.visible');
    cy.screenshot('01-pipeline-exitoso', { capture: 'fullPage' });
  });

  it('02 - pull request con el pipeline fallido (pestaña Checks)', () => {
    cy.visit(PR_CHECKS);
    // Título del panel derecho: el job de Cypress (fallido) quedó seleccionado
    cy.contains('span.text-bold', 'Cypress - UI y API', { timeout: 30000 }).should('be.visible');
    cy.screenshot('02-pr-pipeline-fallido', { capture: 'viewport' });
  });

  it('03 - resumen del run fallido (Cypress falla, k6 pasa, reportes publicados)', () => {
    cy.visit(RUN_FALLIDO);
    cy.contains('Failure', { timeout: 30000 }).should('be.visible');
    cy.contains('k6 - Rendimiento GET /booking', { timeout: 30000 }).should('be.visible');
    cy.screenshot('03-run-fallido', { capture: 'fullPage' });
  });
});

describe('Evidencias - Reportes locales', { baseUrl: null }, () => {
  it('04 - reporte HTML de Cypress (UI + API)', () => {
    cy.visit('reports/html/index.html');
    // Espera a que mochawesome termine de renderizar (antes muestra "Generating Report")
    cy.contains('Flujo 1 - Selección dinámica y validación de compra', { timeout: 15000 }).should('be.visible');
    cy.contains('Generating Report').should('not.exist');
    cy.screenshot('04-reporte-cypress', { capture: 'fullPage' });
  });

  it('05 - reporte HTML de k6', () => {
    cy.visit('reports/k6-summary.html');
    cy.contains('PERF-01', { timeout: 15000 }).should('be.visible');
    cy.screenshot('05-reporte-k6', { capture: 'viewport' });
  });
});

describe('Evidencias - Hallazgos de UI (SauceDemo)', () => {
  beforeEach(() => {
    cy.loginAs('standard');
  });

  it('DEF-01 - se completa una compra con el carrito vacío', () => {
    HeaderComponent.cartBadgeShouldNotExist();
    HeaderComponent.openCart();
    CartPage.shouldBeVisible();
    cy.get(CartPage.selectors.item).should('not.exist');

    CartPage.goToCheckout();
    cy.fixture('checkout').then(({ valid }) => CheckoutPage.fillInformation(valid));
    CheckoutPage.continue();

    // El resumen se muestra para un pedido sin productos
    cy.url().should('include', '/checkout-step-two.html');
    cy.get(CheckoutPage.selectors.total).should('be.visible');
    cy.screenshot('DEF-01b-resumen-carrito-vacio', { capture: 'runner' });

    CheckoutPage.finish();
    CheckoutPage.orderShouldBeConfirmed();
    cy.screenshot('DEF-01-checkout-carrito-vacio', { capture: 'runner' });
  });

  it('DEF-02 - el código postal acepta caracteres inválidos', () => {
    InventoryPage.getProducts().then(([firstProduct]) => {
      InventoryPage.addToCart(firstProduct.name);
    });
    HeaderComponent.openCart();
    CartPage.goToCheckout();
    CheckoutPage.fillInformation({ firstName: 'Julian', lastName: 'QA', postalCode: 'abc!@#' });
    CheckoutPage.continue();

    // El valor inválido es aceptado y el flujo avanza al resumen
    cy.url().should('include', '/checkout-step-two.html');
    cy.screenshot('DEF-02-codigo-postal-invalido', { capture: 'runner' });
  });
});
