const getBlocksService = require('../services/getBlocks');

function getBlocksHandler(fastify) {
  const getBlocks = getBlocksService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    fastify.log.info({ message: 'getBlocks handler', societyId: query?.society_id, logTrace });
    const rows = await getBlocks({ query, logTrace });
    return reply.code(200).send({ success: true, data: rows });
  };
}

module.exports = getBlocksHandler;
