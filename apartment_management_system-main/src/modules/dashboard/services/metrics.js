const dashboardRepo = require('../repository/dashboard');

/**
 * Builds a TrendValue object comparing current vs previous period.
 */
function buildTrend(current, previous, period = 'vs last month') {
  const curr = Number(current) || 0;
  const prev = Number(previous) || 0;
  let direction = 'neutral';
  if (curr > prev) direction = 'up';
  else if (curr < prev) direction = 'down';
  return { value: curr - prev, direction, period };
}

function dashboardMetricsService(fastify) {
  const repo = dashboardRepo(fastify);

  return async ({ society_id, logTrace }) => {
    fastify.log.info({ message: 'dashboard metrics service', logTrace });
    const knex = await fastify.knex;

    // Run all queries in parallel for speed
    const [
      residentRaw,
      unitRaw,
      visitorRaw,
      complaintRaw,
      financialRaw,
      staffRaw,
      assetRaw,
      meetingRaw,
    ] = await Promise.all([
      repo.getResidentMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getUnitMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getVisitorMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getComplaintMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getFinancialMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getStaffMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getAssetMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getMeetingMetrics.call(knex, { society_id, logTrace }).catch(() => ({})),
    ]);

    // ── Residents ────────────────────────────────────────────────────────────
    const totalResidents  = Number(residentRaw?.total)   || 0;
    const activeResidents = Number(residentRaw?.active)  || 0;
    const moveIns         = Number(residentRaw?.move_ins) || 0;
    const moveOuts        = Number(residentRaw?.move_outs) || 0;
    const lastMonthMoveIns = Number(residentRaw?.last_month_move_ins) || 0;

    const residents = {
      total:    totalResidents,
      active:   activeResidents,
      new:      moveIns,
      moveIns,
      moveOuts,
      trend:    buildTrend(moveIns, lastMonthMoveIns),
    };

    // ── Units ────────────────────────────────────────────────────────────────
    const totalUnits    = Number(unitRaw?.total)    || 0;
    const occupiedUnits = Number(unitRaw?.occupied) || 0;
    const vacantUnits   = Number(unitRaw?.vacant)   || 0;
    const occupancyRate = totalUnits > 0
      ? parseFloat(((occupiedUnits / totalUnits) * 100).toFixed(1))
      : 0;

    const units = {
      total:     totalUnits,
      occupied:  occupiedUnits,
      vacant:    vacantUnits,
      occupancy: occupancyRate,
      trend:     buildTrend(occupancyRate, occupancyRate, 'occupancy rate'),
    };

    // ── Visitors ─────────────────────────────────────────────────────────────
    const visitors = {
      total:  Number(visitorRaw?.total)  || 0,
      active: Number(visitorRaw?.active) || 0,
      today:  Number(visitorRaw?.today)  || 0,
      trend:  buildTrend(Number(visitorRaw?.today) || 0, 0, 'today'),
    };

    // ── Complaints ───────────────────────────────────────────────────────────
    const thisMonthComplaints = Number(complaintRaw?.this_month) || 0;
    const lastMonthComplaints = Number(complaintRaw?.last_month) || 0;

    const complaints = {
      total:      Number(complaintRaw?.total)       || 0,
      open:       Number(complaintRaw?.open)        || 0,
      inProgress: Number(complaintRaw?.in_progress) || 0,
      resolved:   Number(complaintRaw?.resolved)    || 0,
      trend:      buildTrend(thisMonthComplaints, lastMonthComplaints),
    };

    // ── Financials ───────────────────────────────────────────────────────────
    const monthlyCollection  = parseFloat(financialRaw?.monthly_collection  || 0);
    const lastMonthCollection = parseFloat(financialRaw?.last_month_collection || 0);
    const pendingPayments    = parseFloat(financialRaw?.pending_payments    || 0);
    const overdueAmount      = parseFloat(financialRaw?.overdue_amount      || 0);
    const totalBilled        = parseFloat(financialRaw?.total_billed        || 0);
    const collectionRate     = totalBilled > 0
      ? parseFloat(((monthlyCollection / totalBilled) * 100).toFixed(1))
      : 0;

    const financials = {
      monthlyCollection,
      pendingPayments,
      overdueAmount,
      collectionRate,
      trend: buildTrend(monthlyCollection, lastMonthCollection),
    };

    // ── Staff ────────────────────────────────────────────────────────────────
    const staff = {
      total:   Number(staffRaw?.total)   || 0,
      active:  Number(staffRaw?.active)  || 0,
      onLeave: Number(staffRaw?.on_leave) || 0,
      trend:   buildTrend(Number(staffRaw?.active) || 0, 0, 'active staff'),
    };

    // ── Assets ───────────────────────────────────────────────────────────────
    const assets = {
      total:       Number(assetRaw?.total)       || 0,
      operational: Number(assetRaw?.operational) || 0,
      maintenance: Number(assetRaw?.maintenance) || 0,
      retired:     Number(assetRaw?.retired)     || 0,
      trend:       buildTrend(Number(assetRaw?.operational) || 0, 0, 'operational'),
    };

    // ── Meetings ─────────────────────────────────────────────────────────────
    const meetings = {
      upcoming:  Number(meetingRaw?.upcoming)   || 0,
      thisMonth: Number(meetingRaw?.this_month) || 0,
      completed: Number(meetingRaw?.completed)  || 0,
      trend:     buildTrend(Number(meetingRaw?.upcoming) || 0, 0, 'upcoming'),
    };

    return {
      residents,
      units,
      visitors,
      complaints,
      financials,
      staff,
      assets,
      meetings,
    };
  };
}

module.exports = dashboardMetricsService;