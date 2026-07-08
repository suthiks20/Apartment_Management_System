const getMetrics       = require('./metrics');
const getStats         = require('./stats');
const getCommandCenter = require('./commandCenter');

const getSummary = {
  tags: ['DASHBOARD'],
  summary: 'Get dashboard summary',
  response: { 200: { type: 'object', additionalProperties: true } }
};

module.exports = { getMetrics, getStats, getSummary, getCommandCenter };