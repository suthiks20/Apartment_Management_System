const deleteAssetsService = require("../services/delete");

function deleteAssetsHandler(fastify) {
  const deleteAssets = deleteAssetsService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await deleteAssets({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteAssetsHandler;
