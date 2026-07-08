const dashboardRepo = require('../repository/dashboard');

function dashboardSummaryService(fastify) {
  const repo = dashboardRepo(fastify);

  return async ({ society_id, logTrace }) => {
    fastify.log.info({ message: 'dashboard summary service', logTrace });
    const knex = await fastify.knex;

    const [residentRaw, unitRaw, visitorRaw, complaintRaw] = await Promise.all([
      repo.getResidentMetrics.call(knex, { society_id, logTrace }),
      repo.getUnitMetrics.call(knex, { society_id, logTrace }),
      repo.getVisitorMetrics.call(knex, { society_id, logTrace }),
      repo.getComplaintMetrics.call(knex, { society_id, logTrace }),
    ]);

    const totalUnits    = Number(unitRaw?.total    ?? 0);
    const occupiedUnits = Number(unitRaw?.occupied ?? 0);

    return {
      totalResidents:   Number(residentRaw?.total)   || 0,
      activeResidents:  Number(residentRaw?.active)  || 0,
      totalOwners:      Number(residentRaw?.owners)  || 0,
      totalTenants:     Number(residentRaw?.tenants) || 0,
      totalUnits,
      occupiedUnits,
      vacantUnits:      totalUnits - occupiedUnits,
      ownerOccupied:    Number(unitRaw?.owner_occupied)   || 0,
      tenantOccupied:   Number(unitRaw?.tenant_occupied)  || 0,
      totalVisitors:    Number(visitorRaw?.total)  || 0,
      visitorsToday:    Number(visitorRaw?.today)  || 0,
      totalComplaints:  Number(complaintRaw?.total) || 0,
      openComplaints:   Number(complaintRaw?.open)  || 0,
    };
  };
}

module.exports = dashboardSummaryService;
