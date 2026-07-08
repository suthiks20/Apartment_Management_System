const societiesRepo = require('../repository/societies');

function getAllSocietiesService(fastify) {
  const { findAll } = societiesRepo(fastify);
  return async ({ logTrace }) => {
    fastify.log.info({ message: 'get all societies service', logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { logTrace });
  };
}

module.exports = getAllSocietiesService;
