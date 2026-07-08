const createSosAlertService = require("../services/createSosAlert");

function createSosAlertHandler(fastify) {
  const doCreate = createSosAlertService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await doCreate({ body, user: request.user, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createSosAlertHandler;
