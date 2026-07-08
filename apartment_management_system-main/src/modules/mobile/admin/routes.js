const mobileAdminDashboardHandler = require('./controller');
const { getMobileAdminDashboard } = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/dashboard',
    schema: getMobileAdminDashboard,
    handler: mobileAdminDashboardHandler(fastify),
  });
};
