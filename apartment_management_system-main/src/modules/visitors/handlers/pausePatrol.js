const svcFactory = require("../services/pausePatrol");
function pausePatrolHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => reply.code(200).send(await svc({ params: request.params, user: request.user, logTrace: request.logTrace }));
}
module.exports = pausePatrolHandler;
