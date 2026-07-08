const residentsRepo = require('../repository/residents');

function exportResidentsService(fastify) {
  const { findAllWithJoins } = residentsRepo(fastify);

  return async ({ society_id, unit_id, logTrace }) => {
    fastify.log.info({ message: 'export residents service', logTrace });
    const knex = await fastify.knex;

    // Fetch up to 5000 rows for export
    return findAllWithJoins.call(knex, {
      filters: { society_id, unit_id },
      limit: 5000,
      offset: 0,
      logTrace,
    });
  };
}

module.exports = exportResidentsService;
