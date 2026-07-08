const getInvoiceByIdService = require('../services/getInvoiceById');

function getInvoiceByIdHandler(fastify) {
  const getInvoiceById = getInvoiceByIdService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const user = request.user;
    const response = await getInvoiceById({ params, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getInvoiceByIdHandler;
