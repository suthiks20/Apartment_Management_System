const resolveSosAlertService = require("../services/resolveSosAlert");

function resolveSosAlertHandler(fastify) {
  const doResolve = resolveSosAlertService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await doResolve({ params, body, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = resolveSosAlertHandler;
