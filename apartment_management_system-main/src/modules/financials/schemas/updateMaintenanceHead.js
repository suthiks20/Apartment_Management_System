const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const putUpdateMaintenanceHead = {
  tags: ['FINANCIALS'],
  summary: 'Update a maintenance head',
  description: 'Partially updates a maintenance head. At least one field must be provided.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      head_name: { type: 'string', minLength: 2, maxLength: 100 },
      amount: { type: 'number', minimum: 0.01 },
      gst_applicable: { type: 'boolean' },
      gst_rate: { type: 'number', minimum: 0, maximum: 100 },
      frequency: { type: 'string', enum: ['MONTHLY', 'QUARTERLY', 'ANNUAL', 'ONE_TIME'] },
      is_active: { type: 'boolean' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        society_id: { type: 'integer' },
        head_name: { type: 'string' },
        head_type: { type: 'string' },
        calculation_basis: { type: 'string' },
        amount: { type: 'number' },
        gst_applicable: { type: 'boolean' },
        gst_rate: { type: 'number' },
        frequency: { type: 'string' },
        is_active: { type: 'boolean' },
        updated_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = putUpdateMaintenanceHead;
