const complaintsRepo = require('../repository/complaints');

function listCategoriesService(fastify) {
  const { findAllCategories } = complaintsRepo(fastify);

  return async ({ query, logTrace }) => {
    fastify.log.info({ message: 'list complaint categories service', logTrace });
    const knex = await fastify.knex;

    const { society_id, include_inactive } = query;

    return findAllCategories.call(knex, {
      societyId: society_id,
      includeInactive: include_inactive === 'true' || include_inactive === true,
      logTrace
    });
  };
}

module.exports = listCategoriesService;
