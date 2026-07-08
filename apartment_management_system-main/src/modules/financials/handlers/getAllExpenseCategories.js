const getAllExpenseCategoriesService = require('../services/getAllExpenseCategories');

function getAllExpenseCategoriesHandler(fastify) {
  const getAllExpenseCategories = getAllExpenseCategoriesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const user = request.user;
    const response = await getAllExpenseCategories({ query, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getAllExpenseCategoriesHandler;
