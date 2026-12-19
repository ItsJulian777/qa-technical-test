import { toCents } from '../utils/money';

class CartPage {
  selectors = {
    item: '[data-test="inventory-item"]',
    itemName: '[data-test="inventory-item-name"]',
    itemPrice: '[data-test="inventory-item-price"]',
    checkoutButton: '[data-test="checkout"]',
  };

  shouldBeVisible() {
    cy.url().should('include', '/cart.html');
  }

  /** Lee los productos del carrito: [{ name, price }] con precio en centavos. */
  getItems() {
    return cy.get(this.selectors.item).then(($items) =>
      Cypress._.map($items, (item) => ({
        name: Cypress.$(item).find(this.selectors.itemName).text().trim(),
        price: toCents(Cypress.$(item).find(this.selectors.itemPrice).text()),
      })),
    );
  }

  removeItem(productName) {
    cy.contains(this.selectors.item, productName)
      .find('button')
      .should('have.text', 'Remove')
      .click();
    // El producto debe desaparecer del carrito
    cy.contains(this.selectors.item, productName).should('not.exist');
  }

  goToCheckout() {
    cy.get(this.selectors.checkoutButton).click();
  }
}

export default new CartPage();
