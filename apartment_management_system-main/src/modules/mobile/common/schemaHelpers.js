const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/**
 * Builds a mobile Fastify schema that reuses an existing (web) schema's
 * body/querystring/params validation as-is, but replaces the response shape
 * with the mobile {success, message, data} envelope - every mobile API in
 * this project must return that envelope, while the underlying web schemas
 * return raw records/arrays instead.
 */
function reuseValidation(existingSchema, { summary, description, successCode = 200, dataType = 'object' } = {}) {
  const { body, querystring, params } = existingSchema;
  const dataSchema = dataType === 'array'
    ? { type: 'array', items: { type: 'object', additionalProperties: true } }
    : { type: 'object', additionalProperties: true };

  return {
    tags: ['MOBILE'],
    summary: summary || existingSchema.summary,
    ...(description && { description }),
    security: [{ bearerAuth: [] }],
    ...(body && { body }),
    ...(querystring && { querystring }),
    ...(params && { params }),
    response: {
      [successCode]: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: dataSchema,
        },
      },
      ...errorSchemas,
    },
  };
}

module.exports = { reuseValidation };
