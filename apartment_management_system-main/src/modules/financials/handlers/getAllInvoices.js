const getAllInvoicesService = require('../services/getAllInvoices');

function getAllInvoicesHandler(fastify) {
  const getAllInvoices = getAllInvoicesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const user = request.user;
    const response = await getAllInvoices({ query, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getAllInvoicesHandler;
