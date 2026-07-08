const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const putApproveExpense = {
  tags: ['FINANCIALS'],
  summary: 'Approve or reject an expense',
  description: 'Approves or rejects a PENDING expense. Rejection requires a reason.',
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
    required: ['action'],
    additionalProperties: false,
    properties: {
      action: { type: 'string', enum: ['APPROVED', 'REJECTED'] },
      rejection_reason: { type: 'string', minLength: 5, maxLength: 500, nullable: true },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string' },
        approved_by: { type: 'string', nullable: true },
        rejection_reason: { type: 'string', nullable: true },
        updated_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = putApproveExpense;
