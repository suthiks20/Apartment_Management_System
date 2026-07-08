const createCategoryService = require('../services/createCategory');

function createCategoryHandler(fastify) {
  const createCategory = createCategoryService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createCategory({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createCategoryHandler;
