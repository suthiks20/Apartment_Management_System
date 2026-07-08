const getAllSosAlertsService = require("../services/getAllSosAlerts");

function getAllSosAlertsHandler(fastify) {
  const doGetAll = getAllSosAlertsService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await doGetAll({ query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllSosAlertsHandler;
