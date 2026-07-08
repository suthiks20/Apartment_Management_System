const createRecurringPassService = require("../services/createRecurringPass");

function createRecurringPassHandler(fastify) {
  const doCreate = createRecurringPassService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await doCreate({ body, user: request.user, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createRecurringPassHandler;
