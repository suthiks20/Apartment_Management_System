const mobileFinanceDashboardHandler = require('./controller');
const { getMobileFinanceDashboard } = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/dashboard',
    schema: getMobileFinanceDashboard,
    handler: mobileFinanceDashboardHandler(fastify),
  });
};
