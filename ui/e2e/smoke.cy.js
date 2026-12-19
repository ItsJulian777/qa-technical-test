describe('Smoke', () => {
  it('carga la página de login', () => {
    cy.visit('/');
    cy.get('[data-test="login-button"]').should('be.visible');
  });
});
