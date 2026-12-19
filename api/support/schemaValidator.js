import Ajv from 'ajv';

const ajv = new Ajv({ allErrors: true });

/** Valida un body contra un esquema JSON y muestra los errores de ajv si no cumple. */
export const expectSchema = (body, schema, name = 'respuesta') => {
  const validate = ajv.compile(schema);
  const valid = validate(body);
  expect(valid, `${name} cumple el esquema. Errores: ${ajv.errorsText(validate.errors)}`).to.be.true;
};
