class LoginPage {
  selectors = {
    username: '[data-test="username"]',
    password: '[data-test="password"]',
    loginButton: '[data-test="login-button"]',
    error: '[data-test="error"]',
  };

  visit() {
    cy.visit('/');
  }

  login(username, password) {
    cy.get(this.selectors.username).clear().type(username);
    cy.get(this.selectors.password).clear().type(password, { log: false });
    cy.get(this.selectors.loginButton).click();
  }
}

export default new LoginPage();
