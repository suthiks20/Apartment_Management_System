const getAllAssetsService = require("../services/getAll");

function getAllAssetsHandler(fastify) {
  const getAllAssets = getAllAssetsService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user?.society_id ?? 1,
    };
    const response = await getAllAssets({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllAssetsHandler;
