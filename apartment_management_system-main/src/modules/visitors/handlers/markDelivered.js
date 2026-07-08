const markDeliveredService = require("../services/markDelivered");

function markDeliveredHandler(fastify) {
  const doMark = markDeliveredService(fastify);
  return async (request, reply) => {
    const { params, body, query, logTrace } = request;
    const response = await doMark({ params, body, query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = markDeliveredHandler;
