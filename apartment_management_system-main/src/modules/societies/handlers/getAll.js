const getAllSocietiesService = require('../services/getAll');

function getAllSocietiesHandler(fastify) {
  const getAll = getAllSocietiesService(fastify);
  return async (request, reply) => {
    const data = await getAll({ logTrace: request.logTrace });
    return reply.code(200).send(data);
  };
}

module.exports = getAllSocietiesHandler;
