/**
 * Genera el payload de una reserva válida con datos únicos por ejecución.
 * Los overrides permiten construir variantes (actualizaciones, casos negativos).
 */
const isoDate = (daysFromToday) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
};

export const buildBooking = (overrides = {}) => ({
  firstname: `QA${Date.now()}`,
  lastname: 'Automation',
  totalprice: 150,
  depositpaid: true,
  bookingdates: {
    checkin: isoDate(10),
    checkout: isoDate(15),
  },
  additionalneeds: 'Breakfast',
  ...overrides,
});
