const unitsRepo = require('../repository/units');

function getUnitsSummaryService(fastify) {
  const { getUnitSummary } = unitsRepo(fastify);

  return async ({ user, query, logTrace }) => {
    fastify.log.info({ message: 'get units summary service', logTrace });
    const knex = await fastify.knex;

    let society_id = query?.society_id;
    if (user && user.role !== 'SUPER_ADMIN') {
      society_id = user.society_id;
    }

    const raw = await getUnitSummary.call(knex, { society_id, logTrace });
    return {
      total_units:    Number(raw?.total_units    ?? 0),
      vacant:         Number(raw?.vacant         ?? 0),
      owner_occupied: Number(raw?.owner_occupied ?? 0),
      rented:         Number(raw?.rented         ?? 0),
    };
  };
}

module.exports = getUnitsSummaryService;
