const getAssetsByIdService = require("../services/getById");

function getAssetsByIdHandler(fastify) {
  const getAssetsById = getAssetsByIdService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await getAssetsById({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAssetsByIdHandler;
