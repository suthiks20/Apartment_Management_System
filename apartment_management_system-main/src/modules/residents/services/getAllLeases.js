const residentsRepo = require('../repository/residents');

function getAllLeasesService(fastify) {
  const { getAllLeases } = residentsRepo(fastify);

  return async ({ query, logTrace }) => {
    fastify.log.info({ message: 'get all leases service', logTrace });
    const knex = await fastify.knex;

    const societyId = query?.society_id ? Number(query.society_id) : null;
    const unitId    = query?.unit_id    ? Number(query.unit_id)    : undefined;
    const search    = query?.search     || undefined;
    const page      = Number(query?.page      || 1);
    const pageSize  = Number(query?.page_size || 99999);
    const offset    = (page - 1) * pageSize;

    const status = query?.status || undefined;

    return getAllLeases.call(knex, {
      filters: { society_id: societyId, unit_id: unitId, search, status },
      limit:   pageSize,
      offset,
      logTrace,
    });
  };
}

module.exports = getAllLeasesService;
