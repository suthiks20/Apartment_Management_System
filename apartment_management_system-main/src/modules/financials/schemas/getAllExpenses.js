const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllExpenses = {
  tags: ['FINANCIALS'],
  summary: 'Get all expenses',
  description: 'Returns a paginated list of expenses for the society.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      pageSize: { type: 'integer', minimum: 1, default: 10 },
      society_id: { type: 'integer', nullable: true },
      status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED'], nullable: true },
      category_id: { type: 'string', format: 'uuid', nullable: true },
      date_from: { type: 'string', format: 'date', nullable: true },
      date_to: { type: 'string', format: 'date', nullable: true },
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
              category_id: { type: 'string', nullable: true },
              vendor_id: { type: 'string', nullable: true },
              expense_date: { type: 'string' },
              description: { type: 'string' },
              amount: { type: 'number' },
              gst_amount: { type: 'number', nullable: true },
              status: { type: 'string' },
              created_at: { type: 'string' },
              category: { type: 'string', nullable: true },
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

module.exports = getAllExpenses;
