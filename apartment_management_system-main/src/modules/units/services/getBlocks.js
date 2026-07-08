const unitsRepo = require('../repository/units');

function getBlocksService(fastify) {
  const repo = unitsRepo(fastify);

  // TODO: Replace query.society_id with request.user.society_id after M11 Auth is built
  return async ({ query, logTrace }) => {
    fastify.log.info({ message: 'get blocks service', logTrace });
    const knex = await fastify.knex;
    const { society_id } = query;
    const rows = await repo.findBlocks.call(knex, { society_id, logTrace });
    return rows;
  };
}

module.exports = getBlocksService;
