const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getResidentsDashboard = {
  tags: ['RESIDENTS'],
  summary: 'Get residents and units dashboard summary',
  querystring: {
    type: 'object',
    required: ['society_id'],
    properties: {
      society_id: { type: 'integer' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        residents: {
          type: 'object',
          properties: {
            total: { type: 'integer' },
            active: { type: 'integer' },
            owners: { type: 'integer' },
            tenants: { type: 'integer' },
            family: { type: 'integer' },
            move_ins_this_month: { type: 'integer' },
            move_outs_this_month: { type: 'integer' }
          }
        },
        units: {
          type: 'object',
          properties: {
            total: { type: 'integer' },
            occupied: { type: 'integer' },
            vacant: { type: 'integer' },
            occupancy_rate_percent: { type: 'number' }
          }
        }
      }
    },
    ...errorSchemas
  }
};

module.exports = getResidentsDashboard;