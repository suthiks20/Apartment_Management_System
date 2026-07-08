const deactivatePassService = require("../services/deactivatePass");

function deactivatePassHandler(fastify) {
  const doDeactivate = deactivatePassService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const response = await doDeactivate({ params, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deactivatePassHandler;
