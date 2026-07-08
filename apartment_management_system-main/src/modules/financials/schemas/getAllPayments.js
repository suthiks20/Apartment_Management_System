const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllPayments = {
  tags: ['FINANCIALS'],
  summary: 'Get all payments',
  description: 'Returns a paginated list of payments for the society.',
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
      resident_id: { type: 'string', format: 'uuid', nullable: true },
      payment_mode: { type: 'string', nullable: true },
      status: { type: 'string', nullable: true },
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
              invoice_id: { type: 'string' },
              society_id: { type: 'integer' },
              unit_id: { type: 'integer' },
              payment_date: { type: 'string' },
              amount: { type: 'number' },
              payment_mode: { type: 'string' },
              gateway_ref: { type: 'string', nullable: true },
              status: { type: 'string' },
              receipt_url: { type: 'string', nullable: true },
              created_at: { type: 'string' },
              updated_at: { type: 'string' },
              resident_name: { type: 'string', nullable: true },
              unit_number: { type: 'string', nullable: true },
              invoice_number: { type: 'string', nullable: true },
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

module.exports = getAllPayments;
