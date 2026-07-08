const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateInvoice = {
  tags: ['FINANCIALS'],
  summary: 'Create a new invoice',
  description: 'Creates an invoice with line items for a unit and resident. Generates invoice number automatically.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['unit_id', 'resident_id', 'billing_period', 'invoice_date', 'due_date', 'line_items'],
    additionalProperties: false,
    properties: {
      unit_id: { type: 'integer' },
      resident_id: { type: 'string', format: 'uuid' },
      billing_period: { type: 'string', pattern: '^[A-Z]{3}-[0-9]{4}$' },
      invoice_date: { type: 'string', format: 'date' },
      due_date: { type: 'string', format: 'date' },
      penalty_amount: { type: 'number', minimum: 0, nullable: true },
      line_items: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          required: ['maintenance_head_id', 'description', 'quantity', 'rate', 'gst_rate'],
          additionalProperties: false,
          properties: {
            maintenance_head_id: { type: 'string', format: 'uuid' },
            description: { type: 'string', minLength: 3, maxLength: 200 },
            quantity: { type: 'number', minimum: 0.001 },
            rate: { type: 'number', minimum: 0.01 },
            gst_rate: { type: 'number', minimum: 0, maximum: 100 },
          },
        },
      },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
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

module.exports = postCreateInvoice;
