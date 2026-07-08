const getPaymentsByInvoiceService = require('../services/getPaymentsByInvoice');

function getPaymentsByInvoiceHandler(fastify) {
  const getPaymentsByInvoice = getPaymentsByInvoiceService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const user = request.user;
    const response = await getPaymentsByInvoice({ params, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getPaymentsByInvoiceHandler;
