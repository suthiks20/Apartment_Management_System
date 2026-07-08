const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const trendValue = {
  type: 'object',
  properties: {
    value:     { type: 'number' },
    direction: { type: 'string', enum: ['up', 'down', 'neutral'] },
    period:    { type: 'string' },
  },
};

const getMetrics = {
  tags: ['DASHBOARD'],
  summary: 'Get dashboard metrics',
  description: 'Returns aggregated metrics for all modules — residents, units, visitors, complaints, financials, staff, assets, meetings.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      period: { type: 'string', enum: ['today', 'week', 'month', 'quarter', 'year'] },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            residents: {
              type: 'object',
              properties: {
                total:    { type: 'number' },
                active:   { type: 'number' },
                new:      { type: 'number' },
                moveIns:  { type: 'number' },
                moveOuts: { type: 'number' },
                trend:    trendValue,
              },
            },
            units: {
              type: 'object',
              properties: {
                total:     { type: 'number' },
                occupied:  { type: 'number' },
                vacant:    { type: 'number' },
                occupancy: { type: 'number' },
                trend:     trendValue,
              },
            },
            visitors: {
              type: 'object',
              properties: {
                total:  { type: 'number' },
                active: { type: 'number' },
                today:  { type: 'number' },
                trend:  trendValue,
              },
            },
            complaints: {
              type: 'object',
              properties: {
                total:      { type: 'number' },
                open:       { type: 'number' },
                inProgress: { type: 'number' },
                resolved:   { type: 'number' },
                trend:      trendValue,
              },
            },
            financials: {
              type: 'object',
              properties: {
                monthlyCollection: { type: 'number' },
                pendingPayments:   { type: 'number' },
                overdueAmount:     { type: 'number' },
                collectionRate:    { type: 'number' },
                trend:             trendValue,
              },
            },
            staff: {
              type: 'object',
              properties: {
                total:   { type: 'number' },
                active:  { type: 'number' },
                onLeave: { type: 'number' },
                trend:   trendValue,
              },
            },
            assets: {
              type: 'object',
              properties: {
                total:       { type: 'number' },
                operational: { type: 'number' },
                maintenance: { type: 'number' },
                retired:     { type: 'number' },
                trend:       trendValue,
              },
            },
            meetings: {
              type: 'object',
              properties: {
                upcoming:  { type: 'number' },
                thisMonth: { type: 'number' },
                completed: { type: 'number' },
                trend:     trendValue,
              },
            },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = getMetrics;