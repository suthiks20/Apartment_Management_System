const approveExpenseService = require('../services/approveExpense');

function approveExpenseHandler(fastify) {
  const approveExpense = approveExpenseService(fastify);
  return async (request, reply) => {
    const { body, params, logTrace } = request;
    const user = request.user;
    const response = await approveExpense({ body, params, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = approveExpenseHandler;
