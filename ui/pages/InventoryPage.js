import { toCents } from '../utils/money';

class InventoryPage {
  selectors = {
    title: '[data-test="title"]',
    sortSelect: '[data-test="product-sort-container"]',
    item: '[data-test="inventory-item"]',
    itemName: '[data-test="inventory-item-name"]',
    itemPrice: '[data-test="inventory-item-price"]',
  };

  shouldBeVisible() {
    cy.url().should('include', '/inventory.html');
    cy.get(this.selectors.item).should('have.length.greaterThan', 0);
  }

  /**
   * Ordena el catálogo. Valores de la app:
   * 'az' | 'za' | 'lohi' (Price low to high) | 'hilo' (Price high to low)
   */
  sortBy(option) {
    cy.get(this.selectors.sortSelect).select(option);
    cy.get(this.selectors.sortSelect).should('have.value', option);
  }

  /**
   * Lee todos los productos del catálogo tal como se muestran.
   * Devuelve [{ name, price }] con el precio en centavos.
   * Es la base de la selección dinámica: nada depende de nombres o posiciones fijas.
   */
  getProducts() {
    return cy.get(this.selectors.item).then(($items) =>
      Cypress._.map($items, (item) => ({
        name: Cypress.$(item).find(this.selectors.itemName).text().trim(),
        price: toCents(Cypress.$(item).find(this.selectors.itemPrice).text()),
      })),
    );
  }

  /** Agrega un producto al carrito ubicando su tarjeta por el nombre leído dinámicamente. */
  addToCart(productName) {
    cy.contains(this.selectors.item, productName)
      .find('button')
      .should('have.text', 'Add to cart')
      .click();
    // El botón cambia a "Remove": confirma que la acción se aplicó
    cy.contains(this.selectors.item, productName)
      .find('button')
      .should('have.text', 'Remove');
  }
}

export default new InventoryPage();
