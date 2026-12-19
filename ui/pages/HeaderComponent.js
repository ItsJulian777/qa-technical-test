class HeaderComponent {
  selectors = {
    cartLink: '[data-test="shopping-cart-link"]',
    cartBadge: '[data-test="shopping-cart-badge"]',
  };

  /** Valida el número que muestra el contador del carrito. */
  cartCountShouldBe(expected) {
    cy.get(this.selectors.cartBadge).should('have.text', String(expected));
  }

  /** Valida que el contador no se muestre (carrito vacío). */
  cartBadgeShouldNotExist() {
    cy.get(this.selectors.cartBadge).should('not.exist');
  }

  openCart() {
    cy.get(this.selectors.cartLink).click();
  }
}

export default new HeaderComponent();
