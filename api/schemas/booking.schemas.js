/**
 * Esquemas JSON (draft-07) que definen el contrato esperado de Restful Booker.
 * Validan estructura, tipos y campos obligatorios de las respuestas.
 */
const isoDate = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' };

export const bookingSchema = {
  type: 'object',
  required: ['firstname', 'lastname', 'totalprice', 'depositpaid', 'bookingdates'],
  properties: {
    firstname: { type: 'string', minLength: 1 },
    lastname: { type: 'string', minLength: 1 },
    totalprice: { type: 'number' },
    depositpaid: { type: 'boolean' },
    bookingdates: {
      type: 'object',
      required: ['checkin', 'checkout'],
      properties: { checkin: isoDate, checkout: isoDate },
      additionalProperties: false,
    },
    additionalneeds: { type: 'string' },
  },
  additionalProperties: false,
};

export const createBookingResponseSchema = {
  type: 'object',
  required: ['bookingid', 'booking'],
  properties: {
    bookingid: { type: 'integer', minimum: 1 },
    booking: bookingSchema,
  },
  additionalProperties: false,
};

export const authResponseSchema = {
  type: 'object',
  required: ['token'],
  properties: { token: { type: 'string', minLength: 1 } },
};
