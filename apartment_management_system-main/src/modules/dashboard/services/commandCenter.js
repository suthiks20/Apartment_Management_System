const commandCenterRepo = require('../repository/commandCenter');

/**
 * Computes a 0–100 Society Health Score from live DB data.
 *
 * Weights:
 *   complaint_health  25%  — penalises open & overdue complaints
 *   vacancy_health    25%  — rewards high occupancy
 *   parking_health    15%  — rewards healthy parking utilisation (< 95%)
 *   lease_health      25%  — active leases relative to tenants
 *   security_health   10%  — penalises active SOS alerts
 */
function computeHealthScore({
  total_units, occupied_units,
  total_complaints, open_complaints, overdue_complaints,
  total_parking, parking_occupied,
  active_leases, total_tenants,
  active_sos,
}) {
  const vacancyHealth = total_units > 0
    ? Math.round((occupied_units / total_units) * 100)
    : 100;

  const complaintOpenRatio  = total_complaints > 0 ? open_complaints    / total_complaints : 0;
  const complaintOverdueRatio = total_complaints > 0 ? overdue_complaints / total_complaints : 0;
  const complaintHealth = Math.max(0, Math.round(100 - (complaintOpenRatio * 50) - (complaintOverdueRatio * 50)));

  const parkingUtil = total_parking > 0 ? parking_occupied / total_parking : 0;
  const parkingHealth = parkingUtil >= 0.95
    ? Math.max(0, Math.round((1 - parkingUtil) * 100 * 20))
    : 100;

  const leaseHealth = total_tenants > 0
    ? Math.min(100, Math.round((active_leases / total_tenants) * 100))
    : 100;

  const securityHealth = Math.max(0, 100 - (active_sos * 25));

  const score = Math.round(
    (complaintHealth * 0.25) +
    (vacancyHealth   * 0.25) +
    (parkingHealth   * 0.15) +
    (leaseHealth     * 0.25) +
    (securityHealth  * 0.10)
  );

  let grade;
  if (score >= 90)      grade = 'Excellent';
  else if (score >= 75) grade = 'Good';
  else if (score >= 50) grade = 'Average';
  else                  grade = 'Poor';

  return {
    score,
    grade,
    components: {
      complaint_health: complaintHealth,
      vacancy_health:   vacancyHealth,
      parking_health:   parkingHealth,
      lease_health:     leaseHealth,
      security_health:  securityHealth,
    },
  };
}

function buildAlertCenter({
  criticalSos,
  highSos,
  overstayedVisitors,
  oldOpenComplaints,
  moderateOpenComplaints,
  expiringLeases,
  longVacantUnits,
  pendingDeliveries,
}) {
  const now = new Date();

  const critical = [
    ...criticalSos.map(s => ({
      type:        'SOS_TRIGGERED',
      alert_type:  s.alert_type,
      label:       `${s.alert_type} Alert — Unit ${s.unit_number || 'Unknown'}`,
      detail:      s.description || null,
      unit_number: s.unit_number || null,
      resident:    s.resident_name || null,
      created_at:  s.created_at,
    })),
  ];

  const high = [
    ...highSos.map(s => ({
      type:        'SECURITY_INCIDENT',
      alert_type:  s.alert_type,
      label:       `${s.alert_type} — Unit ${s.unit_number || 'Unknown'}`,
      detail:      s.description || null,
      unit_number: s.unit_number || null,
      created_at:  s.created_at,
    })),
    ...overstayedVisitors.map(v => {
      const hours = v.check_in_at
        ? Math.round((now - new Date(v.check_in_at)) / (1000 * 60 * 60))
        : null;
      return {
        type:        'VISITOR_OVERSTAYED',
        label:       `Visitor overstayed: ${v.visitor_name}${hours ? ` (${hours}h)` : ''}`,
        unit_number: v.unit_number || null,
        visitor_type: v.visitor_type || null,
        hours_inside: hours,
        created_at:  v.check_in_at,
      };
    }),
    ...oldOpenComplaints.map(c => ({
      type:        'OPEN_COMPLAINT_7_DAYS',
      label:       `Unresolved 7+ days: ${c.title || 'Complaint'}`,
      unit_number: c.unit_number || null,
      priority:    c.priority || null,
      created_at:  c.created_at,
    })),
  ];

  const medium = [
    ...moderateOpenComplaints.map(c => ({
      type:        'OPEN_COMPLAINT_3_DAYS',
      label:       `Unresolved 3+ days: ${c.title || 'Complaint'}`,
      unit_number: c.unit_number || null,
      priority:    c.priority || null,
      created_at:  c.created_at,
    })),
    ...expiringLeases.map(l => {
      const daysLeft = l.end_date
        ? Math.ceil((new Date(l.end_date) - now) / (1000 * 60 * 60 * 24))
        : null;
      return {
        type:        'LEASE_EXPIRING',
        label:       `Lease expiring${daysLeft !== null ? ` in ${daysLeft} days` : ''}: ${l.resident_name || 'Resident'} — Unit ${l.unit_number || '?'}`,
        unit_number: l.unit_number || null,
        resident:    l.resident_name || null,
        days_left:   daysLeft,
        end_date:    l.end_date,
        created_at:  l.end_date,
      };
    }),
  ];

  const low = [
    ...longVacantUnits.map(u => {
      const daysVacant = u.updated_at
        ? Math.floor((now - new Date(u.updated_at)) / (1000 * 60 * 60 * 24))
        : null;
      return {
        type:        'VACANT_30_DAYS',
        label:       `Unit vacant${daysVacant ? ` for ${daysVacant} days` : ''}: ${u.unit_number || u.unit_id}`,
        unit_number: u.unit_number || null,
        block_name:  u.block_name || null,
        days_vacant: daysVacant,
        created_at:  u.updated_at,
      };
    }),
  ];

  if (pendingDeliveries > 0) {
    low.push({
      type:       'PENDING_DELIVERIES',
      label:      `${pendingDeliveries} pending deliver${pendingDeliveries === 1 ? 'y' : 'ies'} awaiting collection`,
      count:      pendingDeliveries,
      created_at: null,
    });
  }

  return {
    total:    critical.length + high.length + medium.length + low.length,
    critical: { count: critical.length, items: critical },
    high:     { count: high.length,     items: high },
    medium:   { count: medium.length,   items: medium },
    low:      { count: low.length,      items: low },
  };
}

function commandCenterService(fastify) {
  const repo = commandCenterRepo(fastify);

  return async ({ society_id, logTrace }) => {
    fastify.log.info({ message: 'command center service', logTrace });
    const knex = await fastify.knex;

    const [
      topCounts,
      sosAlerts,
      visitorQueue,
      societyOverview,
      alertRaw,
      healthRaw,
      activityFeed,
      blockPerformance,
    ] = await Promise.all([
      repo.getTopSectionCounts.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getActiveSosAlerts.call(knex, { society_id, logTrace }).catch(() => []),
      repo.getVisitorQueue.call(knex, { society_id, logTrace }).catch(() => []),
      repo.getSocietyOverview.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getAlertCenterData.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getHealthScoreData.call(knex, { society_id, logTrace }).catch(() => ({})),
      repo.getActivityFeed.call(knex, { society_id, limit: 20, logTrace }).catch(() => []),
      repo.getBlockPerformance.call(knex, { society_id, logTrace }).catch(() => []),
    ]);

    const alertCenter = buildAlertCenter({
      criticalSos:             alertRaw.criticalSos             || [],
      highSos:                 alertRaw.highSos                 || [],
      overstayedVisitors:      alertRaw.overstayedVisitors      || [],
      oldOpenComplaints:       alertRaw.oldOpenComplaints       || [],
      moderateOpenComplaints:  alertRaw.moderateOpenComplaints  || [],
      expiringLeases:          alertRaw.expiringLeases          || [],
      longVacantUnits:         alertRaw.longVacantUnits         || [],
      pendingDeliveries:       alertRaw.pendingDeliveries       || 0,
    });

    const healthScore = computeHealthScore({
      total_units:        Number(healthRaw.total_units        ?? 0),
      occupied_units:     Number(healthRaw.occupied_units     ?? 0),
      total_complaints:   Number(healthRaw.total_complaints   ?? 0),
      open_complaints:    Number(healthRaw.open_complaints    ?? 0),
      overdue_complaints: Number(healthRaw.overdue_complaints ?? 0),
      total_parking:      Number(healthRaw.total_parking      ?? 0),
      parking_occupied:   Number(healthRaw.parking_occupied   ?? 0),
      active_leases:      Number(healthRaw.active_leases      ?? 0),
      total_tenants:      Number(healthRaw.total_tenants      ?? 0),
      active_sos:         Number(healthRaw.active_sos         ?? 0),
    });

    const normalizedBlocks = (blockPerformance || []).map(b => ({
      block_id:       b.block_id,
      block_name:     b.block_name,
      total_units:    Number(b.total_units    ?? 0),
      occupied_units: Number(b.occupied_units ?? 0),
      vacant_units:   Number(b.vacant_units   ?? 0),
      total_residents: Number(b.total_residents ?? 0),
      total_vehicles: Number(b.total_vehicles ?? 0),
      open_complaints: Number(b.open_complaints ?? 0),
    }));

    return {
      top_section: {
        sos_count:          Number(topCounts.sos_count          ?? 0),
        sos_alerts:         sosAlerts.slice(0, 10),
        emergency_events:   Number(topCounts.emergency_events   ?? 0),
        security_incidents: Number(topCounts.security_incidents ?? 0),
        open_complaints:    Number(topCounts.open_complaints    ?? 0),
        visitor_waiting:    Number(topCounts.visitor_waiting    ?? 0),
        active_visitors:    Number(topCounts.active_visitors    ?? 0),
      },
      society_overview:  societyOverview,
      alert_center:      alertCenter,
      health_score:      healthScore,
      activity_feed:     activityFeed,
      block_performance: normalizedBlocks,
      visitor_queue: {
        pending_count: visitorQueue.length,
        visitors:      visitorQueue,
      },
    };
  };
}

module.exports = commandCenterService;
