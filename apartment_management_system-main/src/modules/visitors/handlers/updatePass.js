const updatePassService = require("../services/updatePass");

function updatePassHandler(fastify) {
  const doUpdate = updatePassService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await doUpdate({ params, body, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updatePassHandler;
