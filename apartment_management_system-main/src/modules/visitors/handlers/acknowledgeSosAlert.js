const resolveSosAlertService = require("../services/resolveSosAlert");

function acknowledgeSosAlertHandler(fastify) {
  const doResolve = resolveSosAlertService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const body = { status: 'ACKNOWLEDGED', ...request.body };
    const response = await doResolve({ params, body, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = acknowledgeSosAlertHandler;
