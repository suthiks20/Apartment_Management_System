const createExpenseCategoryService = require('../services/createExpenseCategory');

function createExpenseCategoryHandler(fastify) {
  const createExpenseCategory = createExpenseCategoryService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const user = request.user;
    const response = await createExpenseCategory({ body, logTrace, user });
    return reply.code(201).send(response);
  };
}

module.exports = createExpenseCategoryHandler;
