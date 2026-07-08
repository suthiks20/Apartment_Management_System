const getDashboardService = require('../services/getDashboard');

function getDashboardHandler(fastify) {
  const getDashboard = getDashboardService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await getDashboard({ query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getDashboardHandler;
