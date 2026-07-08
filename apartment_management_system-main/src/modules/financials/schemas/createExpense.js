const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateExpense = {
  tags: ['FINANCIALS'],
  summary: 'Create an expense',
  description: 'Records a society expense. Expenses above EXPENSE_APPROVAL_THRESHOLD are set to PENDING for approval.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['category_id', 'expense_date', 'description', 'amount'],
    additionalProperties: false,
    properties: {
      category_id: { type: 'string', format: 'uuid' },
      expense_date: { type: 'string', format: 'date' },
      description: { type: 'string', minLength: 3, maxLength: 300 },
      amount: { type: 'number', minimum: 0.01 },
      gst_amount: { type: 'number', minimum: 0, nullable: true },
      vendor_id: { type: 'string', format: 'uuid', nullable: true },
      bill_url: { type: 'string', format: 'uri', nullable: true },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        society_id: { type: 'integer' },
        category_id: { type: 'string' },
        vendor_id: { type: 'string', nullable: true },
        expense_date: { type: 'string' },
        description: { type: 'string' },
        amount: { type: 'number' },
        gst_amount: { type: 'number' },
        bill_url: { type: 'string', nullable: true },
        status: { type: 'string' },
        created_at: { type: 'string' },
        updated_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = postCreateExpense;
