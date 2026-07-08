const getVisitorDashboardService = require("../services/getVisitorDashboard");

function getVisitorDashboardHandler(fastify) {
  const doGet = getVisitorDashboardService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await doGet({ query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getVisitorDashboardHandler;
