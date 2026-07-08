const svcFactory = require("../services/getPatrolSession");
function getPatrolSessionHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => reply.code(200).send(await svc({ params: request.params, user: request.user, logTrace: request.logTrace }));
}
module.exports = getPatrolSessionHandler;
