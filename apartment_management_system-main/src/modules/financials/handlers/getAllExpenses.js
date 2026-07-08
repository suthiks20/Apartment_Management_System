const getAllExpensesService = require('../services/getAllExpenses');

function getAllExpensesHandler(fastify) {
  const getAllExpenses = getAllExpensesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const user = request.user;
    const response = await getAllExpenses({ query, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getAllExpensesHandler;
