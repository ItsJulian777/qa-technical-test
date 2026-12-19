/**
 * Convierte un texto de monto ("$29.99", "Tax: $2.40", "Total: $62.62") a centavos (entero).
 * Trabajar en centavos evita errores de punto flotante (en JS 0.1 + 0.2 !== 0.3).
 */
export const toCents = (text) => {
  const numeric = String(text).replace(/[^0-9.]/g, '');
  if (numeric === '') {
    throw new Error(`No se encontró un monto en el texto: "${text}"`);
  }
  return Math.round(parseFloat(numeric) * 100);
};

/** Formatea centavos como "$12.34" (solo para mensajes legibles en los reportes). */
export const formatCents = (cents) => `$${(cents / 100).toFixed(2)}`;
