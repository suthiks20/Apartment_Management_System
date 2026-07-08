const residentsRepo = require('../repository/residents');

function dashboardService(fastify) {
  const repo = residentsRepo(fastify);

  return async ({ query, logTrace }) => {
    fastify.log.info({ message: 'residents dashboard service', logTrace });
    const knex = await fastify.knex;
    const { society_id } = query;

    const [residentStats, unitStats, leaseStats] = await Promise.all([
      repo.getDashboardStats.call(knex, { society_id, logTrace }),
      knex('units')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .select(
          knex.raw('COUNT(unit_id) as total_units'),
          knex.raw("COUNT(*) FILTER (WHERE occupancy_status = 'VACANT' OR occupancy_status IS NULL) as vacant_units"),
          knex.raw("COUNT(*) FILTER (WHERE occupancy_status != 'VACANT' AND occupancy_status IS NOT NULL) as occupied_units")
        )
        .first(),
      knex('lease_agreements')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .where('status', 'ACTIVE')
        .count('* as active_leases')
        .first()
        .catch(() => ({ active_leases: 0 })),
    ]);

    const totalUnits   = Number(unitStats?.total_units   ?? 0);
    const vacantUnits  = Number(unitStats?.vacant_units  ?? 0);
    const occupiedUnits = Number(unitStats?.occupied_units ?? totalUnits - vacantUnits);
    const occupancyRate = totalUnits > 0
      ? parseFloat(((occupiedUnits / totalUnits) * 100).toFixed(2))
      : 0;

    return {
      // Flat structure for easy frontend consumption
      total_units:          totalUnits,
      occupied_units:       occupiedUnits,
      vacant_units:         vacantUnits,
      occupancy_pct:        occupancyRate,

      total_residents:      Number(residentStats?.total_residents      ?? 0),
      active_residents:     Number(residentStats?.active_residents     ?? 0),
      total_owners:         Number(residentStats?.total_owners         ?? 0),
      total_tenants:        Number(residentStats?.total_tenants        ?? 0),
      total_members:        Number(residentStats?.total_members        ?? 0),
      move_ins_this_month:  Number(residentStats?.move_ins_this_month  ?? 0),
      move_outs_this_month: Number(residentStats?.move_outs_this_month ?? 0),

      active_leases:        Number(leaseStats?.active_leases ?? 0),

      // Keep nested structure for backward compatibility
      residents: {
        total:                Number(residentStats?.total_residents      ?? 0),
        active:               Number(residentStats?.active_residents     ?? 0),
        owners:               Number(residentStats?.total_owners         ?? 0),
        tenants:              Number(residentStats?.total_tenants        ?? 0),
        total_members:        Number(residentStats?.total_members        ?? 0),
        move_ins_this_month:  Number(residentStats?.move_ins_this_month  ?? 0),
        move_outs_this_month: Number(residentStats?.move_outs_this_month ?? 0),
      },
      units: {
        total:                totalUnits,
        occupied:             occupiedUnits,
        vacant:               vacantUnits,
        occupancy_rate_percent: occupancyRate,
      },
    };
  };
}

module.exports = dashboardService;
