const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllMaintenanceHeads = {
  tags: ['FINANCIALS'],
  summary: 'Get all maintenance heads',
  description: 'Returns a paginated list of active maintenance heads for the society.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      pageSize: { type: 'integer', minimum: 1, default: 10 },
      society_id: { type: 'integer', nullable: true },
      head_type: { type: 'string', enum: ['MAINTENANCE', 'UTILITY', 'FUND', 'OTHER'], nullable: true },
      frequency: { type: 'string', enum: ['MONTHLY', 'QUARTERLY', 'ANNUAL', 'ONE_TIME'], nullable: true },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              head_name: { type: 'string' },
              head_type: { type: 'string' },
              calculation_basis: { type: 'string' },
              amount: { type: 'number' },
              gst_applicable: { type: 'boolean' },
              gst_rate: { type: 'number' },
              frequency: { type: 'string' },
              is_active: { type: 'boolean' },
            },
          },
        },
        meta: {
          type: 'object',
          properties: {
            pagination: {
              type: 'object',
              properties: {
                total: { type: 'integer' },
                page: { type: 'integer' },
                page_size: { type: 'integer' },
                total_pages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = getAllMaintenanceHeads;
