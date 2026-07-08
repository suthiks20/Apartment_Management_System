const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreatePayment = {
  tags: ['FINANCIALS'],
  summary: 'Record a payment for an invoice',
  description: 'Records a payment against an invoice. Idempotent — duplicate idempotency_key returns existing record with HTTP 200.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['amount', 'payment_mode', 'idempotency_key'],
    additionalProperties: false,
    properties: {
      amount: { type: 'number', minimum: 0.01 },
      payment_mode: { type: 'string', enum: ['UPI', 'NEFT', 'RTGS', 'CARD', 'CASH', 'CHEQUE', 'RAZORPAY'] },
      idempotency_key: { type: 'string', minLength: 1, maxLength: 100 },
      gateway_ref: { type: 'string', maxLength: 100, nullable: true },
    },
  },
  response: {
    201: {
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
        idempotency_key: { type: 'string' },
        status: { type: 'string' },
        created_at: { type: 'string' },
      },
    },
    200: {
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
        idempotency_key: { type: 'string' },
        status: { type: 'string' },
        created_at: { type: 'string' },
      },
    },
    ...errorSchemas,
  },
};

module.exports = postCreatePayment;
