const svcFactory = require("../services/getPatrolDashboard");
function getPatrolDashboardHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => {
    const result = await svc({ user: request.user, query: request.query, logTrace: request.logTrace });
    return reply.code(200).send(result);
  };
}
module.exports = getPatrolDashboardHandler;
