const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getPaymentsByInvoice = {
  tags: ['FINANCIALS'],
  summary: 'Get payments for an invoice',
  description: 'Returns all payments recorded against an invoice, along with current invoice balance.',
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
        invoice: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            invoice_number: { type: 'string' },
            total_amount: { type: 'number' },
            paid_amount: { type: 'number' },
            balance_due: { type: 'number' },
            status: { type: 'string' },
          },
        },
        payments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              amount: { type: 'number' },
              payment_mode: { type: 'string' },
              payment_date: { type: 'string' },
              status: { type: 'string' },
              idempotency_key: { type: 'string' },
            },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = getPaymentsByInvoice;
