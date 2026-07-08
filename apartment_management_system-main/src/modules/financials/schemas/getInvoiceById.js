const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getInvoiceById = {
  tags: ['FINANCIALS'],
  summary: 'Get invoice by ID',
  description: 'Returns a single invoice with its line items. RESIDENT role can only access their own invoices.',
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
        society_id: { type: 'integer' },
        unit_id: { type: 'integer' },
        resident_id: { type: 'string' },
        invoice_number: { type: 'string' },
        billing_period: { type: 'string' },
        invoice_date: { type: 'string' },
        due_date: { type: 'string' },
        subtotal: { type: 'number' },
        gst_amount: { type: 'number' },
        penalty_amount: { type: 'number' },
        total_amount: { type: 'number' },
        paid_amount: { type: 'number' },
        balance_due: { type: 'number' },
        status: { type: 'string' },
        line_items: { type: 'array', items: { type: 'object' } },
        created_at: { type: 'string' },
        updated_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = getInvoiceById;
