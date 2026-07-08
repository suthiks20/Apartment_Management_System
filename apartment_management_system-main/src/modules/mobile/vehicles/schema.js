const { reuseValidation } = require('../common/schemaHelpers');
const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');
const postAddVehicle = require('../../residents/schemas/addVehicle');

const postMobileVehicle = reuseValidation(postAddVehicle, {
  summary: 'Vehicle Entry - register a vehicle',
  description: 'Reuses residents/services/addVehicle.js as-is.',
  successCode: 201,
});

// No dedicated "list vehicles" schema exists in the residents module (only the
// handler); a small querystring schema is defined here since there is nothing
// to reuse for this specific shape.
const getMobileVehiclesList = {
  tags: ['MOBILE'],
  summary: 'Vehicle History - list',
  description: 'Reuses residents/services/getAllVehicles.js as-is.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer' },
      search: { type: 'string' },
      page: { type: 'integer' },
      page_size: { type: 'integer' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: { type: 'array', items: { type: 'object', additionalProperties: true } },
      },
    },
    ...errorSchemas,
  },
};

module.exports = { postMobileVehicle, getMobileVehiclesList };
