const createDeliveryService = require("../services/createDelivery");

function createDeliveryHandler(fastify) {
  const doCreate = createDeliveryService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await doCreate({ body, user: request.user, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createDeliveryHandler;
