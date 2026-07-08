const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllExpenseCategories = {
  tags: ['FINANCIALS'],
  summary: 'Get all expense categories',
  description: 'Returns a paginated list of active expense categories for the society.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      pageSize: { type: 'integer', minimum: 1, default: 10 },
      society_id: { type: 'integer', nullable: true },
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
              society_id: { type: 'integer' },
              category_name: { type: 'string' },
              is_active: { type: 'boolean' },
              created_at: { type: 'string' },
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

module.exports = getAllExpenseCategories;
