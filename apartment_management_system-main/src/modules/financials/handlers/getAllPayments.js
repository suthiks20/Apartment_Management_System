const getAllPaymentsService = require('../services/getAllPayments');

function getAllPaymentsHandler(fastify) {
  const getAllPayments = getAllPaymentsService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const user = request.user;
    const response = await getAllPayments({ query, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getAllPaymentsHandler;
