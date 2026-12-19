import {
  ping,
  createToken,
  createBooking,
  getBooking,
  updateBooking,
  deleteBooking,
  expectResponseTime,
} from '../support/bookingApi';
import { buildBooking } from '../support/bookingBuilder';
import { expectSchema } from '../support/schemaValidator';
import {
  bookingSchema,
  createBookingResponseSchema,
  authResponseSchema,
} from '../schemas/booking.schemas';

describe('API Restful Booker - Ciclo de vida de una reserva', () => {
  let token;
  let bookingId; // id dinámico de la reserva creada por cada test

  before(() => {
    // Warm-up + criterio de entrada (API-HC-01): el servidor de Heroku puede estar "dormido"
    ping().its('status').should('eq', 201);

    // API-AUTH-01: token para las operaciones protegidas (PUT, DELETE)
    createToken().then((res) => {
      expect(res.status).to.eq(200);
      expectSchema(res.body, authResponseSchema, 'respuesta de /auth');
      token = res.body.token;
    });
  });

  beforeEach(() => {
    bookingId = null;
  });

  // Teardown: si un test dejó una reserva creada (incluso si falló a mitad), se elimina
  afterEach(() => {
    if (bookingId) {
      deleteBooking(bookingId, token);
    }
  });

  it('crea, consulta, actualiza y elimina una reserva (API-BK-01 a 09)', () => {
    const payload = buildBooking();
    const changes = { firstname: `${payload.firstname}Upd`, totalprice: 275, additionalneeds: 'Late checkout' };
    const updatedPayload = { ...payload, ...changes };

    // 1 y 2. Crear la reserva y validar la creación
    createBooking(payload).then((res) => {
      expect(res.status, 'POST /booking status').to.eq(200);
      expect(res.headers['content-type']).to.include('application/json');
      expectSchema(res.body, createBookingResponseSchema, 'respuesta de creación');
      expect(res.body.booking, 'datos enviados vs. recibidos').to.deep.equal(payload);
      expectResponseTime(res, 'POST /booking');

      bookingId = res.body.bookingid;
      cy.log(`bookingid generado: ${bookingId}`);
    });

    // 3. Obtener la reserva con el bookingid dinámico
    cy.then(() => getBooking(bookingId)).then((res) => {
      expect(res.status, 'GET /booking/{id} status').to.eq(200);
      expectSchema(res.body, bookingSchema, 'reserva consultada');
      expect(res.body, 'la reserva consultada coincide con la creada').to.deep.equal(payload);
      expectResponseTime(res, 'GET /booking/{id}');
    });

    // 4. Actualizar la reserva (PUT reemplaza el recurso completo)
    cy.then(() => updateBooking(bookingId, updatedPayload, token)).then((res) => {
      expect(res.status, 'PUT /booking/{id} status').to.eq(200);
      expectSchema(res.body, bookingSchema, 'respuesta de actualización');
      expect(res.body, 'la respuesta refleja los cambios').to.deep.equal(updatedPayload);
      expectResponseTime(res, 'PUT /booking/{id}');
    });

    // 5. Consultar de nuevo y validar que la actualización persistió
    cy.then(() => getBooking(bookingId)).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body.firstname, 'firstname actualizado').to.eq(changes.firstname);
      expect(res.body.totalprice, 'totalprice actualizado').to.eq(changes.totalprice);
      expect(res.body.additionalneeds, 'additionalneeds actualizado').to.eq(changes.additionalneeds);
      expect(res.body.lastname, 'los campos no modificados se conservan').to.eq(payload.lastname);
      expect(res.body.bookingdates).to.deep.equal(payload.bookingdates);
    });

    // 6. Eliminar la reserva
    cy.then(() => deleteBooking(bookingId, token)).then((res) => {
      // La documentación de Restful Booker define 201 Created para DELETE
      // (lo convencional sería 200/204: se reporta como hallazgo)
      expect(res.status, 'DELETE /booking/{id} status').to.eq(201);
      expectResponseTime(res, 'DELETE /booking/{id}');
    });

    // 7. Validar que la reserva ya no está disponible
    cy.then(() => getBooking(bookingId)).then((res) => {
      expect(res.status, 'GET de una reserva eliminada').to.eq(404);
      bookingId = null; // ya se eliminó: el teardown no tiene nada que limpiar
    });
  });

  context('Manejo de errores', () => {
    let original;

    beforeEach(() => {
      // Cada test negativo crea su propia reserva: no depende de otros tests
      original = buildBooking();
      createBooking(original).then((res) => {
        expect(res.status).to.eq(200);
        bookingId = res.body.bookingid;
      });
    });

    it('API-NEG-01: no permite actualizar sin token (403) y la reserva no cambia', () => {
      cy.then(() => updateBooking(bookingId, buildBooking({ firstname: 'NoAutorizado' }))).then((res) => {
        expect(res.status).to.eq(403);
      });
      cy.then(() => getBooking(bookingId)).then((res) => {
        expect(res.body, 'la reserva conserva sus datos originales').to.deep.equal(original);
      });
    });

    it('API-NEG-02: no permite eliminar sin token (403) y la reserva sigue existiendo', () => {
      cy.then(() => deleteBooking(bookingId)).then((res) => {
        expect(res.status).to.eq(403);
      });
      cy.then(() => getBooking(bookingId)).its('status').should('eq', 200);
    });

    it('API-NEG-03: consultar un id inexistente responde 404', () => {
      getBooking(999999999).its('status').should('eq', 404);
    });

    it('API-NEG-04: no crea una reserva con payload incompleto', () => {
      const { firstname, ...incomplete } = buildBooking(); // sin firstname
      createBooking(incomplete).then((res) => {
        cy.log(`Status recibido: ${res.status}`);
        expect(res.status, 'el request es rechazado').to.be.at.least(400);
        expect(res.body, 'no se genera un bookingid').not.to.have.property('bookingid');
        // Lo correcto sería 400 Bad Request con un mensaje descriptivo.
        // Si la API responde 500, se documenta como hallazgo (error del servidor ante un input inválido).
      });
    });
  });
});
