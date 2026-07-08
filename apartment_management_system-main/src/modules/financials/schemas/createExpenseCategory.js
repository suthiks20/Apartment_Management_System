const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateExpenseCategory = {
  tags: ['FINANCIALS'],
  summary: 'Create an expense category',
  description: 'Creates a new expense category for categorising society expenses.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['category_name'],
    additionalProperties: false,
    properties: {
      category_name: { type: 'string', minLength: 2, maxLength: 100 },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        society_id: { type: 'integer' },
        category_name: { type: 'string' },
        is_active: { type: 'boolean' },
        created_at: { type: 'string' },
        updated_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = postCreateExpenseCategory;
