const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateMaintenanceHead = {
  tags: ['FINANCIALS'],
  summary: 'Create a maintenance head',
  description: 'Creates a billing head (e.g. maintenance charge, utility, fund) used to generate invoice line items.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['head_name', 'head_type', 'calculation_basis', 'amount', 'frequency'],
    additionalProperties: false,
    properties: {
      head_name: { type: 'string', minLength: 2, maxLength: 100 },
      head_type: { type: 'string', enum: ['MAINTENANCE', 'UTILITY', 'FUND', 'OTHER'] },
      calculation_basis: { type: 'string', enum: ['FLAT', 'PER_SQFT', 'CUSTOM'] },
      amount: { type: 'number', minimum: 0.01 },
      frequency: { type: 'string', enum: ['MONTHLY', 'QUARTERLY', 'ANNUAL', 'ONE_TIME'] },
      gst_applicable: { type: 'boolean', nullable: true },
      gst_rate: { type: 'number', minimum: 0, maximum: 100, nullable: true },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        society_id: { type: 'integer' },
        head_name: { type: 'string' },
        head_type: { type: 'string' },
        calculation_basis: { type: 'string' },
        amount: { type: 'number' },
        gst_applicable: { type: 'boolean' },
        gst_rate: { type: 'number' },
        frequency: { type: 'string' },
        is_active: { type: 'boolean' },
        created_at: { type: 'string' },
        updated_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = postCreateMaintenanceHead;
