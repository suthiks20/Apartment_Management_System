const updateCategoryService = require('../services/updateCategory');

function updateCategoryHandler(fastify) {
  const updateCategory = updateCategoryService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await updateCategory({ params, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateCategoryHandler;
