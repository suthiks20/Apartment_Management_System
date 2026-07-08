const updateAssetsService = require("../services/update");

function updateAssetsHandler(fastify) {
  const updateAssets = updateAssetsService(fastify);
  return async (request, reply) => {
    const { params: { id }, body, logTrace } = request;
    const response = await updateAssets({ id, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateAssetsHandler;
