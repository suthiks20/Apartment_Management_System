const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getFinanceDashboard = {
  tags: ['FINANCIALS'],
  summary: 'Get finance dashboard',
  description: 'Returns aggregate financial metrics: invoice totals by status, expense totals, payments this month, and top overdue invoices.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      society_id: { type: 'integer', nullable: true },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        invoices: {
          type: 'object',
          properties: {
            total_outstanding: { type: 'number' },
            // Keyed by invoice status (PENDING/PARTIAL/PAID/OVERDUE). Without
            // additionalProperties the serializer strips every key and the
            // client receives `{}` — keep this in sync with the service output.
            by_status: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                properties: {
                  total_amount: { type: 'number' },
                  paid_amount: { type: 'number' },
                  count: { type: 'integer' },
                },
              },
            },
          },
        },
        expenses: {
          type: 'object',
          properties: {
            by_status: {
              type: 'object',
              additionalProperties: {
                type: 'object',
                properties: {
                  total_amount: { type: 'number' },
                  count: { type: 'integer' },
                },
              },
            },
            by_category: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  total_amount: { type: 'number' },
                  count: { type: 'integer' },
                },
              },
            },
          },
        },
        revenue_trend: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              month: { type: 'string' },
              label: { type: 'string' },
              revenue: { type: 'number' },
              collection: { type: 'number' },
            },
          },
        },
        collections_by_week: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              week: { type: 'string' },
              amount: { type: 'number' },
            },
          },
        },
        payments_this_month: { type: 'number' },
        overdue_invoices: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = getFinanceDashboard;
