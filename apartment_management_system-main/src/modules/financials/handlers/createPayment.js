const createPaymentService = require('../services/createPayment');

function createPaymentHandler(fastify) {
  const createPayment = createPaymentService(fastify);
  return async (request, reply) => {
    const { body, params, logTrace } = request;
    const user = request.user;
    const { payment, isExisting } = await createPayment({ body, params, logTrace, user });
    return reply.code(isExisting ? 200 : 201).send(payment);
  };
}

module.exports = createPaymentHandler;
