const getFinanceDashboardService = require('../services/getFinanceDashboard');

function getFinanceDashboardHandler(fastify) {
  const getFinanceDashboard = getFinanceDashboardService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const user = request.user;
    const response = await getFinanceDashboard({ query, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getFinanceDashboardHandler;
