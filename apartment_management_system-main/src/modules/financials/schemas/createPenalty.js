const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const createPenalty = {
  tags: ['FINANCIALS'],
  summary: 'Create a manual penalty',
  description: 'Create a penalty record for a unit with user-provided details.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['society_id', 'applied_date', 'unit_id', 'reason', 'amount'],
    properties: {
      society_id: { type: 'integer' },
      applied_date: { type: 'string', format: 'date' },
      unit_id: { type: 'integer' },
      reason: { type: 'string', minLength: 1 },
      amount: { type: 'number', exclusiveMinimum: 0 },
      status: { type: 'string', enum: ['OVERDUE', 'PAID', 'WAIVED'] },
    },
    additionalProperties: false,
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        society_id: { type: 'integer' },
        unit_id: { type: 'integer' },
        applied_date: { type: 'string' },
        reason: { type: 'string' },
        amount: { type: 'number' },
        status: { type: 'string' },
        created_at: { type: 'string' },
      },
      additionalProperties: true,
    },
    ...errorSchemas,
  },
};

module.exports = createPenalty;
