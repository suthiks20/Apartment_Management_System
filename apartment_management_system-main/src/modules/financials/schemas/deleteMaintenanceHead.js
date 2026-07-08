const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const deleteMaintenanceHead = {
  tags: ['FINANCIALS'],
  summary: 'Soft-delete a maintenance head',
  description: 'Deactivates a maintenance head (sets is_active = false). The head cannot be used in new invoices after this.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        is_active: { type: 'boolean' },
        deleted_at: { type: 'string', nullable: true },
        updated_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = deleteMaintenanceHead;
