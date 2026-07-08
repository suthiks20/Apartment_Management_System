const getAllDeliveriesService = require("../services/getAllDeliveries");

function getAllDeliveriesHandler(fastify) {
  const doGetAll = getAllDeliveriesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await doGetAll({ query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllDeliveriesHandler;
