const residentsRepo = require('../repository/residents');

function getResidentSummaryService(fastify) {
  const { getResidentSummary } = residentsRepo(fastify);

  return async ({ user, query, logTrace }) => {
    fastify.log.info({ message: 'get resident summary service', logTrace });
    const knex = await fastify.knex;

    const society_id = (user && user.role !== 'SUPER_ADMIN')
      ? user.society_id
      : (query.society_id ? Number(query.society_id) : user?.society_id);

    const raw = await getResidentSummary.call(knex, { society_id, logTrace });
    return {
      total_active:  Number(raw?.total_active  || 0),
      total_owners:  Number(raw?.total_owners  || 0),
      total_tenants: Number(raw?.total_tenants || 0),
    };
  };
}

module.exports = getResidentSummaryService;
