import { toCents } from '../utils/money';

class CheckoutPage {
  selectors = {
    firstName: '[data-test="firstName"]',
    lastName: '[data-test="lastName"]',
    postalCode: '[data-test="postalCode"]',
    continueButton: '[data-test="continue"]',
    error: '[data-test="error"]',
    subtotal: '[data-test="subtotal-label"]',
    tax: '[data-test="tax-label"]',
    total: '[data-test="total-label"]',
    finishButton: '[data-test="finish"]',
    completeHeader: '[data-test="complete-header"]',
  };

  /** Paso 1: información del comprador. Solo escribe los campos que vengan con valor. */
  fillInformation({ firstName, lastName, postalCode } = {}) {
    if (firstName) cy.get(this.selectors.firstName).type(firstName);
    if (lastName) cy.get(this.selectors.lastName).type(lastName);
    if (postalCode) cy.get(this.selectors.postalCode).type(postalCode);
  }

  /** Valida que se sigue en el paso 1 del checkout (no se avanzó). */
  shouldStayOnInformationStep() {
    cy.url().should('include', '/checkout-step-one.html');
  }

  continue() {
    cy.get(this.selectors.continueButton).click();
  }

  errorShouldBe(message) {
    cy.get(this.selectors.error).should('be.visible').and('have.text', message);
  }

  /** Paso 2: lee los montos del resumen. Devuelve { subtotal, tax, total } en centavos. */
  getSummaryAmounts() {
    return cy.get(this.selectors.subtotal).invoke('text').then((subtotalText) =>
      cy.get(this.selectors.tax).invoke('text').then((taxText) =>
        cy.get(this.selectors.total).invoke('text').then((totalText) => ({
          subtotal: toCents(subtotalText),
          tax: toCents(taxText),
          total: toCents(totalText),
        })),
      ),
    );
  }

  finish() {
    cy.get(this.selectors.finishButton).click();
  }

  orderShouldBeConfirmed() {
    cy.url().should('include', '/checkout-complete.html');
    cy.get(this.selectors.completeHeader).should('have.text', 'Thank you for your order!');
  }
}

export default new CheckoutPage();
