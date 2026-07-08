const svcFactory = require("../services/regenerateQrPoint");
function regenerateQrPointHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => reply.code(200).send(await svc({ params: request.params, query: request.query, user: request.user, logTrace: request.logTrace }));
}
module.exports = regenerateQrPointHandler;
