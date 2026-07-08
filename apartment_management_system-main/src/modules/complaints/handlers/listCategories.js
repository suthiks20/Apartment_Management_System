const listCategoriesService = require('../services/listCategories');

function listCategoriesHandler(fastify) {
  const listCategories = listCategoriesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await listCategories({ query, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = listCategoriesHandler;
