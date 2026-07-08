const { logQuery } = require('../../../app/commons/helpers');

function commandCenterRepo(fastify) {

  async function getSocietyOverview({ society_id, logTrace }) {
    const knex = this;

    const [unitsRow, residentsRow, vehiclesRow, petsRow, parkingRow] = await Promise.all([
      knex('units')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .select([
          knex.raw('COUNT(*) as total_units'),
          knex.raw(`COUNT(*) FILTER (WHERE occupancy_status IN ('OWNER_OCCUPIED','TENANT_OCCUPIED','RENTED','OCCUPIED')) as occupied_units`),
          knex.raw(`COUNT(*) FILTER (WHERE occupancy_status = 'VACANT' OR occupancy_status IS NULL) as vacant_units`),
        ])
        .first(),

      knex('residents')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .select([
          knex.raw('COUNT(*) as total_residents'),
          knex.raw(`COUNT(*) FILTER (WHERE resident_type = 'OWNER') as total_owners`),
          knex.raw(`COUNT(*) FILTER (WHERE resident_type = 'TENANT') as total_tenants`),
        ])
        .first(),

      knex('vehicles')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .count('id as total_vehicles')
        .first()
        .catch(() => ({ total_vehicles: 0 })),

      knex('pets')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .count('id as total_pets')
        .first()
        .catch(() => ({ total_pets: 0 })),

      knex('parking_slots')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .select([
          knex.raw('COUNT(*) as total_parking'),
          knex.raw(`COUNT(*) FILTER (WHERE parking_status = 'OCCUPIED') as parking_occupied`),
        ])
        .first()
        .catch(() => ({ total_parking: 0, parking_occupied: 0 })),
    ]);

    const totalUnits   = Number(unitsRow?.total_units    ?? 0);
    const occupiedUnits = Number(unitsRow?.occupied_units ?? 0);
    const totalParking  = Number(parkingRow?.total_parking ?? 0);
    const parkingOccupied = Number(parkingRow?.parking_occupied ?? 0);

    return {
      total_units:          totalUnits,
      occupied_units:       occupiedUnits,
      vacant_units:         Number(unitsRow?.vacant_units ?? 0),
      total_residents:      Number(residentsRow?.total_residents ?? 0),
      total_owners:         Number(residentsRow?.total_owners    ?? 0),
      total_tenants:        Number(residentsRow?.total_tenants   ?? 0),
      total_vehicles:       Number(vehiclesRow?.total_vehicles   ?? 0),
      total_pets:           Number(petsRow?.total_pets           ?? 0),
      total_parking_slots:  totalParking,
      parking_occupied:     parkingOccupied,
      parking_occupancy_pct: totalParking > 0
        ? Math.round((parkingOccupied / totalParking) * 100 * 10) / 10
        : 0,
      occupancy_pct: totalUnits > 0
        ? Math.round((occupiedUnits / totalUnits) * 100 * 10) / 10
        : 0,
    };
  }

  async function getActiveSosAlerts({ society_id, logTrace }) {
    const knex = this;
    const query = knex('sos_alerts as s')
      .leftJoin('units as u', 's.unit_id', 'u.unit_id')
      .leftJoin('residents as r', 's.resident_id', 'r.resident_id')
      .select([
        's.id', 's.alert_type', 's.description', 's.status',
        's.created_at', 's.acknowledged_at',
        'u.unit_number',
        'r.full_name as resident_name',
      ])
      .where({ 's.society_id': society_id, 's.is_active': true })
      .whereNull('s.deleted_at')
      .whereIn('s.status', ['ACTIVE', 'OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS'])
      .orderBy('s.created_at', 'asc');
    logQuery({ logger: fastify.log, query, context: 'Active SOS Alerts', logTrace });
    return query;
  }

  async function getVisitorQueue({ society_id, logTrace }) {
    const knex = this;
    const query = knex('visitors as v')
      .leftJoin('units as u', 'v.unit_id', 'u.unit_id')
      .select([
        'v.id', 'v.visitor_name', 'v.visitor_type', 'v.visitor_mobile',
        'v.purpose', 'v.created_at', 'u.unit_number',
      ])
      .where({ 'v.society_id': society_id, 'v.status': 'PENDING', 'v.is_active': true })
      .whereNull('v.deleted_at')
      .orderBy('v.created_at', 'asc')
      .limit(20);
    logQuery({ logger: fastify.log, query, context: 'Visitor Queue', logTrace });
    return query;
  }

  async function getTopSectionCounts({ society_id, logTrace }) {
    const knex = this;
    const now = new Date();

    const [sosRow, complaintsRow, visitorsRow, securityRow] = await Promise.all([
      knex('sos_alerts')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .whereIn('status', ['ACTIVE', 'OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS'])
        .select([
          knex.raw('COUNT(*) as sos_count'),
          knex.raw(`COUNT(*) FILTER (WHERE alert_type IN ('FIRE','MEDICAL','SECURITY_THREAT','VIOLENCE','INTRUDER')) as emergency_count`),
          knex.raw(`COUNT(*) FILTER (WHERE alert_type IN ('THEFT','INTRUDER','VIOLENCE','SECURITY_THREAT')) as security_incident_count`),
        ])
        .first()
        .catch(() => ({ sos_count: 0, emergency_count: 0, security_incident_count: 0 })),

      knex('complaints')
        .where({ society_id })
        .whereIn('status', ['OPEN', 'open'])
        .count('id as open_complaints')
        .first()
        .catch(() => ({ open_complaints: 0 })),

      knex('visitors')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .select([
          knex.raw(`COUNT(*) FILTER (WHERE status = 'PENDING') as visitor_waiting`),
          knex.raw(`COUNT(*) FILTER (WHERE status = 'CHECKED_IN') as active_visitors`),
        ])
        .first()
        .catch(() => ({ visitor_waiting: 0, active_visitors: 0 })),

      knex('sos_alerts')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .whereIn('status', ['ACTIVE', 'OPEN', 'IN_PROGRESS'])
        .whereIn('alert_type', ['THEFT', 'INTRUDER', 'VIOLENCE', 'SECURITY_THREAT'])
        .count('id as count')
        .first()
        .catch(() => ({ count: 0 })),
    ]);

    return {
      sos_count:              Number(sosRow?.sos_count              ?? 0),
      emergency_events:       Number(sosRow?.emergency_count        ?? 0),
      security_incidents:     Number(securityRow?.count             ?? 0),
      open_complaints:        Number(complaintsRow?.open_complaints ?? 0),
      visitor_waiting:        Number(visitorsRow?.visitor_waiting   ?? 0),
      active_visitors:        Number(visitorsRow?.active_visitors   ?? 0),
    };
  }

  async function getAlertCenterData({ society_id, logTrace }) {
    const knex = this;
    const now = new Date();
    const sevenDaysAgo  = new Date(now - 7  * 24 * 60 * 60 * 1000);
    const threeDaysAgo  = new Date(now - 3  * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const overstayThreshold = new Date(now - 4 * 60 * 60 * 1000); // 4 hours

    const [
      criticalSos,
      highSos,
      overstayedVisitors,
      oldOpenComplaints,
      moderateOpenComplaints,
      expiringLeases,
      longVacantUnits,
      pendingDeliveries,
    ] = await Promise.all([

      // CRITICAL: Fire/Medical/Violence SOS
      knex('sos_alerts as s')
        .leftJoin('units as u', 's.unit_id', 'u.unit_id')
        .leftJoin('residents as r', 's.resident_id', 'r.resident_id')
        .select(['s.id', 's.alert_type', 's.description', 's.created_at', 'u.unit_number', 'r.full_name as resident_name'])
        .where({ 's.society_id': society_id, 's.is_active': true })
        .whereNull('s.deleted_at')
        .whereIn('s.status', ['ACTIVE', 'OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS'])
        .whereIn('s.alert_type', ['FIRE', 'MEDICAL', 'VIOLENCE'])
        .orderBy('s.created_at', 'asc')
        .catch(() => []),

      // HIGH: Security/Intruder/Theft SOS
      knex('sos_alerts as s')
        .leftJoin('units as u', 's.unit_id', 'u.unit_id')
        .leftJoin('residents as r', 's.resident_id', 'r.resident_id')
        .select(['s.id', 's.alert_type', 's.description', 's.created_at', 'u.unit_number', 'r.full_name as resident_name'])
        .where({ 's.society_id': society_id, 's.is_active': true })
        .whereNull('s.deleted_at')
        .whereIn('s.status', ['ACTIVE', 'OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS'])
        .whereIn('s.alert_type', ['SECURITY_THREAT', 'INTRUDER', 'THEFT', 'ACCIDENT'])
        .orderBy('s.created_at', 'asc')
        .catch(() => []),

      // HIGH: Overstayed visitors (checked in > 4 hours ago, not checked out)
      knex('visitors as v')
        .leftJoin('units as u', 'v.unit_id', 'u.unit_id')
        .select(['v.id', 'v.visitor_name', 'v.visitor_type', 'v.check_in_at', 'u.unit_number'])
        .where({ 'v.society_id': society_id, 'v.status': 'CHECKED_IN', 'v.is_active': true })
        .whereNull('v.deleted_at')
        .where('v.check_in_at', '<=', overstayThreshold)
        .orderBy('v.check_in_at', 'asc')
        .limit(10)
        .catch(() => []),

      // HIGH: Open complaints older than 7 days
      knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .select(['c.id', 'c.title', 'c.created_at', 'c.priority', 'u.unit_number'])
        .where({ 'c.society_id': society_id })
        .whereIn('c.status', ['OPEN', 'open'])
        .where('c.created_at', '<=', sevenDaysAgo)
        .orderBy('c.created_at', 'asc')
        .limit(10)
        .catch(() => []),

      // MEDIUM: Open complaints 3-7 days old
      knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .select(['c.id', 'c.title', 'c.created_at', 'c.priority', 'u.unit_number'])
        .where({ 'c.society_id': society_id })
        .whereIn('c.status', ['OPEN', 'open'])
        .where('c.created_at', '<=', threeDaysAgo)
        .where('c.created_at', '>', sevenDaysAgo)
        .orderBy('c.created_at', 'asc')
        .limit(10)
        .catch(() => []),

      // MEDIUM: Leases expiring within 30 days
      knex('lease_agreements as l')
        .leftJoin('units as u', 'l.unit_id', 'u.unit_id')
        .leftJoin('residents as r', 'l.resident_id', 'r.resident_id')
        .select(['l.id', 'l.end_date', 'u.unit_number', 'r.full_name as resident_name'])
        .where({ 'l.society_id': society_id, 'l.status': 'ACTIVE', 'l.is_active': true })
        .whereNull('l.deleted_at')
        .where('l.end_date', '>=', now)
        .where('l.end_date', '<=', thirtyDaysFromNow)
        .orderBy('l.end_date', 'asc')
        .limit(10)
        .catch(() => []),

      // LOW: Vacant units > 30 days (units with no active residents for 30+ days)
      knex('units as u')
        .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
        .select(['u.unit_id', 'u.unit_number', 'u.updated_at', 'b.block_name'])
        .where({ 'u.society_id': society_id, 'u.is_active': true })
        .whereNull('u.deleted_at')
        .where(function () {
          this.where('u.occupancy_status', 'VACANT').orWhereNull('u.occupancy_status');
        })
        .where('u.updated_at', '<=', thirtyDaysAgo)
        .orderBy('u.updated_at', 'asc')
        .limit(10)
        .catch(() => []),

      // LOW: Pending deliveries
      knex('delivery_entries')
        .where({ society_id, status: 'RECEIVED', is_active: true })
        .whereNull('deleted_at')
        .count('id as pending_count')
        .first()
        .catch(() => ({ pending_count: 0 })),
    ]);

    return {
      criticalSos,
      highSos,
      overstayedVisitors,
      oldOpenComplaints,
      moderateOpenComplaints,
      expiringLeases,
      longVacantUnits,
      pendingDeliveries: Number(pendingDeliveries?.pending_count ?? 0),
    };
  }

  async function getHealthScoreData({ society_id, logTrace }) {
    const knex = this;
    const now = new Date();
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [units, complaints, parking, leases, tenantsRow, sosRow] = await Promise.all([
      knex('units')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .select([
          knex.raw('COUNT(*) as total'),
          knex.raw(`COUNT(*) FILTER (WHERE occupancy_status IN ('OWNER_OCCUPIED','TENANT_OCCUPIED','RENTED','OCCUPIED')) as occupied`),
        ])
        .first()
        .catch(() => ({ total: 0, occupied: 0 })),

      knex('complaints')
        .where({ society_id })
        .select([
          knex.raw('COUNT(*) as total'),
          knex.raw(`COUNT(*) FILTER (WHERE status IN ('OPEN','open')) as open_count`),
          knex.raw(`COUNT(*) FILTER (WHERE status IN ('OPEN','open') AND created_at <= ?) as overdue_count`, [sevenDaysAgo]),
        ])
        .first()
        .catch(() => ({ total: 0, open_count: 0, overdue_count: 0 })),

      knex('parking_slots')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .select([
          knex.raw('COUNT(*) as total'),
          knex.raw(`COUNT(*) FILTER (WHERE parking_status = 'OCCUPIED') as occupied`),
        ])
        .first()
        .catch(() => ({ total: 0, occupied: 0 })),

      knex('lease_agreements')
        .where({ society_id, status: 'ACTIVE', is_active: true })
        .whereNull('deleted_at')
        .count('id as active_leases')
        .first()
        .catch(() => ({ active_leases: 0 })),

      knex('residents')
        .where({ society_id, is_active: true, resident_type: 'TENANT' })
        .whereNull('deleted_at')
        .count('resident_id as total_tenants')
        .first()
        .catch(() => ({ total_tenants: 0 })),

      knex('sos_alerts')
        .where({ society_id, is_active: true })
        .whereNull('deleted_at')
        .whereIn('status', ['ACTIVE', 'OPEN', 'IN_PROGRESS'])
        .count('id as active_sos')
        .first()
        .catch(() => ({ active_sos: 0 })),
    ]);

    return {
      total_units:        Number(units?.total                    ?? 0),
      occupied_units:     Number(units?.occupied                 ?? 0),
      total_complaints:   Number(complaints?.total               ?? 0),
      open_complaints:    Number(complaints?.open_count          ?? 0),
      overdue_complaints: Number(complaints?.overdue_count       ?? 0),
      total_parking:      Number(parking?.total                  ?? 0),
      parking_occupied:   Number(parking?.occupied               ?? 0),
      active_leases:      Number(leases?.active_leases           ?? 0),
      total_tenants:      Number(tenantsRow?.total_tenants       ?? 0),
      active_sos:         Number(sosRow?.active_sos              ?? 0),
    };
  }

  async function getActivityFeed({ society_id, limit, logTrace }) {
    const knex = this;
    const take = limit || 20;
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      newResidents,
      movedOut,
      checkedIn,
      checkedOut,
      complaintsCreated,
      complaintsResolved,
      newVehicles,
      newPets,
      newLeases,
    ] = await Promise.all([
      // Resident added
      knex('residents as r')
        .leftJoin('units as u', 'r.unit_id', 'u.unit_id')
        .select([
          knex.raw("'RESIDENT_ADDED' as event_type"),
          knex.raw("CONCAT('New resident: ', r.full_name) as label"),
          'u.unit_number',
          'r.created_at as timestamp',
          knex.raw('r.resident_type as sub_type'),
        ])
        .where({ 'r.society_id': society_id, 'r.is_active': true })
        .whereNull('r.deleted_at')
        .where('r.created_at', '>=', since)
        .orderBy('r.created_at', 'desc')
        .limit(10)
        .catch(() => []),

      // Move out
      knex('residents as r')
        .leftJoin('units as u', 'r.unit_id', 'u.unit_id')
        .select([
          knex.raw("'RESIDENT_MOVED_OUT' as event_type"),
          knex.raw("CONCAT('Moved out: ', r.full_name) as label"),
          'u.unit_number',
          'r.move_out_date as timestamp',
          knex.raw('r.resident_type as sub_type'),
        ])
        .where({ 'r.society_id': society_id })
        .whereNull('r.deleted_at')
        .whereNotNull('r.move_out_date')
        .where('r.move_out_date', '>=', since)
        .orderBy('r.move_out_date', 'desc')
        .limit(5)
        .catch(() => []),

      // Visitor checked in
      knex('visitors as v')
        .leftJoin('units as u', 'v.unit_id', 'u.unit_id')
        .select([
          knex.raw("'VISITOR_CHECKED_IN' as event_type"),
          knex.raw("CONCAT('Visitor: ', v.visitor_name, ' checked in') as label"),
          'u.unit_number',
          'v.check_in_at as timestamp',
          knex.raw('v.visitor_type as sub_type'),
        ])
        .where({ 'v.society_id': society_id, 'v.is_active': true })
        .whereNull('v.deleted_at')
        .whereNotNull('v.check_in_at')
        .where('v.check_in_at', '>=', since)
        .orderBy('v.check_in_at', 'desc')
        .limit(10)
        .catch(() => []),

      // Visitor checked out
      knex('visitors as v')
        .leftJoin('units as u', 'v.unit_id', 'u.unit_id')
        .select([
          knex.raw("'VISITOR_CHECKED_OUT' as event_type"),
          knex.raw("CONCAT('Visitor: ', v.visitor_name, ' checked out') as label"),
          'u.unit_number',
          'v.check_out_at as timestamp',
          knex.raw('v.visitor_type as sub_type'),
        ])
        .where({ 'v.society_id': society_id, 'v.is_active': true })
        .whereNull('v.deleted_at')
        .whereNotNull('v.check_out_at')
        .where('v.check_out_at', '>=', since)
        .orderBy('v.check_out_at', 'desc')
        .limit(10)
        .catch(() => []),

      // Complaint created
      knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .select([
          knex.raw("'COMPLAINT_CREATED' as event_type"),
          knex.raw("CONCAT('Complaint: ', c.title) as label"),
          'u.unit_number',
          'c.created_at as timestamp',
          knex.raw('c.priority as sub_type'),
        ])
        .where({ 'c.society_id': society_id })
        .where('c.created_at', '>=', since)
        .orderBy('c.created_at', 'desc')
        .limit(10)
        .catch(() => []),

      // Complaint resolved
      knex('complaints as c')
        .leftJoin('units as u', 'c.unit_id', 'u.unit_id')
        .select([
          knex.raw("'COMPLAINT_RESOLVED' as event_type"),
          knex.raw("CONCAT('Resolved: ', c.title) as label"),
          'u.unit_number',
          'c.resolved_at as timestamp',
          knex.raw('c.priority as sub_type'),
        ])
        .where({ 'c.society_id': society_id })
        .whereNotNull('c.resolved_at')
        .where('c.resolved_at', '>=', since)
        .orderBy('c.resolved_at', 'desc')
        .limit(5)
        .catch(() => []),

      // Vehicle added
      knex('vehicles as v')
        .leftJoin('units as u', 'v.unit_id', 'u.unit_id')
        .select([
          knex.raw("'VEHICLE_ADDED' as event_type"),
          knex.raw("CONCAT('Vehicle added: ', v.vehicle_number) as label"),
          'u.unit_number',
          'v.created_at as timestamp',
          knex.raw('v.vehicle_type as sub_type'),
        ])
        .where({ 'v.society_id': society_id })
        .whereNull('v.deleted_at')
        .where('v.created_at', '>=', since)
        .orderBy('v.created_at', 'desc')
        .limit(5)
        .catch(() => []),

      // Pet added
      knex('pets as p')
        .leftJoin('units as u', 'p.unit_id', 'u.unit_id')
        .select([
          knex.raw("'PET_ADDED' as event_type"),
          knex.raw("CONCAT('Pet added: ', p.pet_name) as label"),
          'u.unit_number',
          'p.created_at as timestamp',
          knex.raw('p.pet_type as sub_type'),
        ])
        .where({ 'p.society_id': society_id })
        .whereNull('p.deleted_at')
        .where('p.created_at', '>=', since)
        .orderBy('p.created_at', 'desc')
        .limit(5)
        .catch(() => []),

      // Lease created
      knex('lease_agreements as l')
        .leftJoin('units as u', 'l.unit_id', 'u.unit_id')
        .leftJoin('residents as r', 'l.resident_id', 'r.resident_id')
        .select([
          knex.raw("'LEASE_CREATED' as event_type"),
          knex.raw("CONCAT('Lease created for ', r.full_name) as label"),
          'u.unit_number',
          'l.created_at as timestamp',
          knex.raw("'LEASE' as sub_type"),
        ])
        .where({ 'l.society_id': society_id })
        .whereNull('l.deleted_at')
        .where('l.created_at', '>=', since)
        .orderBy('l.created_at', 'desc')
        .limit(5)
        .catch(() => []),
    ]);

    const all = [
      ...newResidents,
      ...movedOut,
      ...checkedIn,
      ...checkedOut,
      ...complaintsCreated,
      ...complaintsResolved,
      ...newVehicles,
      ...newPets,
      ...newLeases,
    ]
      .filter(e => e.timestamp)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, take);

    return all;
  }

  async function getBlockPerformance({ society_id, logTrace }) {
    const knex = this;
    const query = knex('blocks as b')
      .leftJoin('units as u', function () {
        this.on('u.block_id', 'b.block_id')
          .andOn(knex.raw('u.is_active = true'))
          .andOnNull('u.deleted_at');
      })
      .leftJoin('residents as r', function () {
        this.on('r.unit_id', 'u.unit_id')
          .andOn(knex.raw('r.is_active = true'))
          .andOnNull('r.deleted_at');
      })
      .leftJoin('vehicles as v', function () {
        this.on('v.unit_id', 'u.unit_id')
          .andOnNull('v.deleted_at');
      })
      .leftJoin('complaints as c', function () {
        this.on('c.unit_id', 'u.unit_id')
          .andOn(knex.raw(`c.status IN ('OPEN','open','IN_PROGRESS','in_progress')`));
      })
      .where({ 'b.society_id': society_id, 'b.is_active': true })
      .whereNull('b.deleted_at')
      .groupBy('b.block_id', 'b.block_name')
      .orderBy('b.block_name')
      .select([
        'b.block_id',
        'b.block_name',
        knex.raw('COUNT(DISTINCT u.unit_id) as total_units'),
        knex.raw(`COUNT(DISTINCT u.unit_id) FILTER (WHERE u.occupancy_status IN ('OWNER_OCCUPIED','TENANT_OCCUPIED','RENTED','OCCUPIED')) as occupied_units`),
        knex.raw(`COUNT(DISTINCT u.unit_id) FILTER (WHERE u.occupancy_status = 'VACANT' OR u.occupancy_status IS NULL) as vacant_units`),
        knex.raw('COUNT(DISTINCT r.resident_id) as total_residents'),
        knex.raw('COUNT(DISTINCT v.id) as total_vehicles'),
        knex.raw('COUNT(DISTINCT c.id) as open_complaints'),
      ]);
    logQuery({ logger: fastify.log, query, context: 'Block Performance', logTrace });
    return query.catch(() => []);
  }

  return {
    getSocietyOverview,
    getActiveSosAlerts,
    getVisitorQueue,
    getTopSectionCounts,
    getAlertCenterData,
    getHealthScoreData,
    getActivityFeed,
    getBlockPerformance,
  };
}

module.exports = commandCenterRepo;
