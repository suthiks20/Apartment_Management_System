const createAssetsService = require("../services/create");

function createAssetsHandler(fastify) {
  const createAssets = createAssetsService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createAssets({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createAssetsHandler;
