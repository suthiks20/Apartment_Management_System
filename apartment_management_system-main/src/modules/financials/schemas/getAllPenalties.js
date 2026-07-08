const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllPenalties = {
  tags: ['FINANCIALS'],
  summary: 'Get all penalties',
  description: 'Returns a paginated list of penalties for the society.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      pageSize: { type: 'integer', minimum: 1, default: 10 },
      society_id: { type: 'integer', nullable: true },
      unit_id: { type: 'integer', nullable: true },
      block_id: { type: 'integer', nullable: true },
      status: { type: 'string', enum: ['OVERDUE', 'PAID', 'WAIVED'], nullable: true },
      applied_date_from: { type: 'string', format: 'date', nullable: true },
      applied_date_to: { type: 'string', format: 'date', nullable: true },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              society_id: { type: 'integer' },
              unit_id: { type: 'integer' },
              unit_number: { type: 'string', nullable: true },
              applied_date: { type: 'string' },
              reason: { type: 'string' },
              amount: { type: 'number' },
              status: { type: 'string' },
              created_at: { type: 'string' },
            },
            additionalProperties: true,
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

module.exports = getAllPenalties;
