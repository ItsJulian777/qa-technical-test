import InventoryPage from '../pages/InventoryPage';
import HeaderComponent from '../pages/HeaderComponent';
import CartPage from '../pages/CartPage';
import CheckoutPage from '../pages/CheckoutPage';
import { formatCents } from '../utils/money';

describe('Flujo 1 - Selección dinámica y validación de compra', () => {
  beforeEach(() => {
    cy.loginAs('standard');
  });

  it('compra el producto de menor y de mayor precio y valida Subtotal + Impuesto = Total', () => {
    // 2. Ordenar por precio (low to high) y validar que el orden sea real
    InventoryPage.sortBy('lohi');

    InventoryPage.getProducts().then((products) => {
      const prices = products.map((p) => p.price);
      const sortedPrices = [...prices].sort((a, b) => a - b);
      expect(prices, 'el catálogo queda ordenado de menor a mayor precio').to.deep.equal(sortedPrices);

      // 3 y 4. Selección dinámica: se calcula el mínimo y el máximo con los precios leídos,
      // sin depender del orden visual, de nombres ni de posiciones.
      const cheapest = products.reduce((min, p) => (p.price < min.price ? p : min));
      const mostExpensive = products.reduce((max, p) => (p.price > max.price ? p : max));
      expect(cheapest.name, 'se seleccionan dos productos distintos').not.to.equal(mostExpensive.name);

      cy.log(`Menor precio: ${cheapest.name} (${formatCents(cheapest.price)})`);
      cy.log(`Mayor precio: ${mostExpensive.name} (${formatCents(mostExpensive.price)})`);

      InventoryPage.addToCart(cheapest.name);
      InventoryPage.addToCart(mostExpensive.name);
      HeaderComponent.cartCountShouldBe(2);

      // El carrito contiene exactamente los productos seleccionados, con el mismo precio del catálogo
      HeaderComponent.openCart();
      CartPage.shouldBeVisible();
      CartPage.getItems().then((items) => {
        expect(items, 'productos en el carrito').to.have.deep.members([cheapest, mostExpensive]);
      });

      // 5. Checkout
      CartPage.goToCheckout();
      cy.fixture('checkout').then(({ valid }) => {
        CheckoutPage.fillInformation(valid);
      });
      CheckoutPage.continue();

      // 6. Validación por fórmula (montos en centavos)
      CheckoutPage.getSummaryAmounts().then(({ subtotal, tax, total }) => {
        cy.log(`Subtotal ${formatCents(subtotal)} + Impuesto ${formatCents(tax)} = Total ${formatCents(total)}`);

        expect(subtotal, 'Subtotal = suma de los precios de los productos seleccionados')
          .to.equal(cheapest.price + mostExpensive.price);
        expect(tax, 'el impuesto es mayor que cero').to.be.greaterThan(0);
        expect(subtotal + tax, 'Subtotal + Impuesto = Total').to.equal(total);
      });

      // 7. Confirmación de la compra
      CheckoutPage.finish();
      CheckoutPage.orderShouldBeConfirmed();
      HeaderComponent.cartBadgeShouldNotExist();
    });
  });
});
