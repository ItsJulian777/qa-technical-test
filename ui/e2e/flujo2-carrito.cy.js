import InventoryPage from '../pages/InventoryPage';
import HeaderComponent from '../pages/HeaderComponent';
import CartPage from '../pages/CartPage';
import CheckoutPage from '../pages/CheckoutPage';
import { formatCents } from '../utils/money';

/**
 * Selecciona dinámicamente 3 productos con precios DISTINTOS a partir del catálogo leído.
 * Precios distintos evitan la ambigüedad de un empate en el precio máximo (caso UI-CAR-03):
 * SauceDemo tiene dos productos con el mismo precio.
 * Se toman el más barato, uno intermedio y el más caro de los precios únicos.
 */
const pickThreeWithDistinctPrices = (products) => {
  const uniqueByPrice = Cypress._.sortBy(Cypress._.uniqBy(products, 'price'), 'price');
  expect(uniqueByPrice.length, 'hay al menos 3 precios distintos en el catálogo').to.be.at.least(3);
  const middle = Math.floor(uniqueByPrice.length / 2);
  return [uniqueByPrice[0], uniqueByPrice[middle], uniqueByPrice[uniqueByPrice.length - 1]];
};

/** Agrega al carrito 3 productos elegidos dinámicamente y los devuelve. */
const addThreeProducts = () =>
  InventoryPage.getProducts().then((products) => {
    const selected = pickThreeWithDistinctPrices(products);
    selected.forEach((p) => {
      cy.log(`Agregando: ${p.name} (${formatCents(p.price)})`);
      InventoryPage.addToCart(p.name);
    });
    return cy.wrap(selected);
  });

describe('Flujo 2 - Carrito y validaciones', () => {
  beforeEach(() => {
    cy.loginAs('standard');
  });

  it('agrega 3 productos, elimina el de mayor precio y valida el error del checkout sin datos', () => {
    // 2 y 3. Agregar 3 productos diferentes y validar el contador
    addThreeProducts().then((selected) => {
      HeaderComponent.cartCountShouldBe(4); //FALLO INTENCIONAL

      HeaderComponent.openCart();
      CartPage.shouldBeVisible();
      CartPage.getItems().then((items) => {
        expect(items, 'el carrito contiene los 3 productos seleccionados').to.have.deep.members(selected);

        // 4. Identificar el de mayor precio leyendo los precios DEL CARRITO
        const maxPrice = Math.max(...items.map((i) => i.price));
        const mostExpensive = items.filter((i) => i.price === maxPrice);
        expect(mostExpensive, 'existe un único producto con el precio máximo').to.have.length(1);
        const [toRemove] = mostExpensive;
        const remaining = items.filter((i) => i.name !== toRemove.name);

        cy.log(`Eliminando el de mayor precio: ${toRemove.name} (${formatCents(toRemove.price)})`);
        CartPage.removeItem(toRemove.name);

        // 5. El contador se actualiza a 2 y el carrito conserva exactamente los otros dos
        HeaderComponent.cartCountShouldBe(2);
        CartPage.getItems().then((itemsAfter) => {
          expect(itemsAfter, 'productos restantes en el carrito').to.have.deep.members(remaining);
        });
      });
    });

    // 6 y 7. Intentar continuar sin datos obligatorios
    CartPage.goToCheckout();
    CheckoutPage.continue();
    CheckoutPage.errorShouldBe('Error: First Name is required');
    CheckoutPage.shouldStayOnInformationStep();
    HeaderComponent.cartCountShouldBe(2);
  });

  // Casos negativos adicionales del checkout, parametrizados (data-driven) desde el fixture
  context('Checkout con un dato obligatorio faltante', () => {
    beforeEach(() => {
      addThreeProducts();
      HeaderComponent.openCart();
      CartPage.goToCheckout();
    });

    // El fixture se carga con require para poder generar un "it" por cada caso
    const { missingFields } = require('../fixtures/checkout.json');

    missingFields.forEach(({ case: caseName, data, error }) => {
      it(`${caseName}: muestra "${error}"`, () => {
        CheckoutPage.fillInformation(data);
        CheckoutPage.continue();
        CheckoutPage.errorShouldBe(error);
        CheckoutPage.shouldStayOnInformationStep();
      });
    });
  });
});
