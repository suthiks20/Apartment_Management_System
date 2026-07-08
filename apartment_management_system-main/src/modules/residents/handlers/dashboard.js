const dashboardService = require('../services/dashboard');

function dashboardHandler(fastify) {
  const dashboard = dashboardService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await dashboard({ query, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = dashboardHandler;
