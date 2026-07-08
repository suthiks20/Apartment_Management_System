const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getMobileFinanceDashboard = {
  tags: ['MOBILE'],
  summary: 'Mobile Finance Dashboard (aggregated)',
  description: [
    'Single aggregated payload for the mobile finance dashboard screen.',
    'Combines financials/getFinanceDashboard.js and financials/getAllPayments.js (recent transactions).',
    'Pure aggregation - no new business logic. No collection-trend time-series is included',
    '(no existing service returns it).',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer', description: 'Required for SUPER_ADMIN' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          additionalProperties: true,
          properties: {
            revenue: {
              type: 'object',
              properties: {
                total_outstanding: { type: 'number' },
                payments_this_month: { type: ['number', 'null'] },
              },
            },
            invoices_by_status: { type: 'object', additionalProperties: true },
            expenses_by_status: { type: 'object', additionalProperties: true },
            paid_count: { type: 'integer' },
            overdue_count: { type: 'integer' },
            overdue_invoices: { type: 'array', items: { type: 'object', additionalProperties: true } },
            recent_transactions: { type: 'array', items: { type: 'object', additionalProperties: true } },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = { getMobileFinanceDashboard };
