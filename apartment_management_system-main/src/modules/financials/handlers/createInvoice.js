const createInvoiceService = require('../services/createInvoice');

function createInvoiceHandler(fastify) {
  const createInvoice = createInvoiceService(fastify);
  return async (request, reply) => {
    const { body, query, logTrace } = request;
    const user = request.user;

    try {
      const response = await createInvoice({ body, query, logTrace, user });
      return reply.code(201).send(response);
    } catch (err) {
      fastify.log.error({
        message: 'CREATE INVOICE VALIDATION ERROR',
        body,
        query,
        user,
        error: err.message,
        stack: err.stack,
      });
      throw err;
    }
  };
}

module.exports = createInvoiceHandler;
