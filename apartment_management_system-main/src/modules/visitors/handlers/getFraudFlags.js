const svcFactory = require("../services/getFraudFlags");
function getFraudFlagsHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => reply.code(200).send(await svc({ query: request.query, user: request.user, logTrace: request.logTrace }));
}
module.exports = getFraudFlagsHandler;
