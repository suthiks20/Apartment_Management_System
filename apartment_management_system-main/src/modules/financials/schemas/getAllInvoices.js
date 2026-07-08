const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllInvoices = {
  tags: ['FINANCIALS'],
  summary: 'Get all invoices',
  description: 'Returns a paginated list of invoices. RESIDENT role is scoped to their own invoices.',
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
      status: { type: 'string', enum: ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE'], nullable: true },
      billing_period: { type: 'string', pattern: '^[A-Z]{3}-[0-9]{4}$', nullable: true },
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
              society_id: { type: 'integer' },
              unit_id: { type: 'integer' },
              resident_id: { type: 'string' },
              invoice_number: { type: 'string' },
              billing_period: { type: 'string' },
              invoice_date: { type: 'string' },
              due_date: { type: 'string' },
              total_amount: { type: 'number' },
              paid_amount: { type: 'number' },
              balance_due: { type: 'number' },
              status: { type: 'string' },
              created_at: { type: 'string' },
              resident_name: { type: 'string', nullable: true },
              unit_number: { type: 'string', nullable: true },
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

module.exports = getAllInvoices;
