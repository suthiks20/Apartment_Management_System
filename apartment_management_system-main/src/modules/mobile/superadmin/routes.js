const mobileSuperAdminDashboardHandler = require('./controller');
const { getMobileSuperAdminDashboard } = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/dashboard',
    schema: getMobileSuperAdminDashboard,
    handler: mobileSuperAdminDashboardHandler(fastify),
  });
};
