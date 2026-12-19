import LoginPage from '../pages/LoginPage';
import InventoryPage from '../pages/InventoryPage';

/**
 * Login por UI con el usuario indicado del fixture users.json.
 * Cada test lo ejecuta en su beforeEach: así las pruebas son independientes
 * (Cypress además limpia cookies y localStorage entre tests, lo que vacía el carrito).
 */
Cypress.Commands.add('loginAs', (userKey = 'standard') => {
  cy.fixture('users').then((users) => {
    const user = users[userKey];
    LoginPage.visit();
    LoginPage.login(user.username, user.password);
    InventoryPage.shouldBeVisible();
  });
});
