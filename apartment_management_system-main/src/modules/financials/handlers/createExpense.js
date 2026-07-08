const createExpenseService = require('../services/createExpense');

function createExpenseHandler(fastify) {
  const createExpense = createExpenseService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const user = request.user;
    const response = await createExpense({ body, logTrace, user });
    return reply.code(201).send(response);
  };
}

module.exports = createExpenseHandler;
