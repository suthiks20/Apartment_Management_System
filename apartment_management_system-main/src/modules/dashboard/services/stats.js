function statsService(fastify) {
  return async ({ society_id }) => {
    const knex = await fastify.knex;

    const safe = fn => fn.catch(() => null);

    const [
      unitsRow,
      residentsRow,
      complaintsRow,
      paymentsRow,
      visitorsRow,
      staffRow,
      societiesRow,
      blocksRow,
      residentTypesRow,
      occupantRow,
      membersRow,
      leasesRow,
      parkingRow,
    ] = await Promise.all([
      // Units — use occupancy_status column directly; no joins to avoid overcounting
      safe(
        knex('units')
          .where({ society_id, is_active: true })
          .whereNull('deleted_at')
          .select(
            knex.raw('COUNT(*) as total'),
            knex.raw(`COUNT(*) FILTER (WHERE occupancy_status IN ('OWNER_OCCUPIED','TENANT_OCCUPIED','RENTED','OCCUPIED')) as occupied`)
          )
          .first()
      ),

      // Active residents (unique residents, no join multiplication)
      safe(
        knex('residents')
          .where({ society_id, is_active: true })
          .whereNull('deleted_at')
          .count('resident_id as total')
          .first()
      ),

      // Open complaints
      safe(
        knex('complaints')
          .where({ society_id })
          .whereIn('status', ['OPEN', 'PENDING', 'IN_PROGRESS', 'open', 'pending', 'in_progress'])
          .count('id as total')
          .first()
      ),

      // Pending invoices
      safe(
        knex('invoices')
          .where({ society_id, status: 'PENDING' })
          .count('id as total')
          .first()
      ),

      // Visitors today
      safe(
        knex('visitors')
          .where({ society_id })
          .whereRaw('DATE(check_in_at) = CURRENT_DATE')
          .count('id as total')
          .first()
      ),

      // Active staff
      safe(
        knex('staff')
          .where({ society_id, is_active: true })
          .count('id as total')
          .first()
      ),

      // Total active societies
      safe(knex('societies').where({ is_active: true }).count('society_id as total').first()),

      // Blocks for this society
      safe(
        knex('blocks')
          .where({ society_id, is_active: true })
          .whereNull('deleted_at')
          .count('block_id as total')
          .first()
      ),

      // Owner/tenant breakdown
      safe(
        knex('residents')
          .where({ society_id, is_active: true })
          .whereNull('deleted_at')
          .select(
            knex.raw("COUNT(*) FILTER (WHERE resident_type = 'OWNER') as owners"),
            knex.raw("COUNT(*) FILTER (WHERE resident_type = 'TENANT') as tenants")
          )
          .first()
      ),

      // Total occupants from units.occupant_count (already recomputed by recomputeUnitOccupancy)
      safe(
        knex('units')
          .where({ society_id, is_active: true })
          .whereNull('deleted_at')
          .select(knex.raw('COALESCE(SUM(occupant_count), 0) as total_occupants'))
          .first()
      ),

      // Total members = SUM(member_count) for active residents
      safe(
        knex('residents')
          .where({ society_id, is_active: true })
          .whereNull('deleted_at')
          .select(knex.raw('COALESCE(SUM(member_count), 0) as total_members'))
          .first()
      ),

      // Active leases
      safe(
        knex('lease_agreements')
          .where({ society_id, is_active: true, status: 'ACTIVE' })
          .whereNull('deleted_at')
          .count('id as total')
          .first()
      ),

      // Parking: occupied slots (best-effort — table may not exist)
      safe(
        knex('parking_slots')
          .where({ society_id, is_active: true, parking_status: 'OCCUPIED' })
          .whereNull('deleted_at')
          .count('id as total')
          .first()
      ),
    ]);

    const total_units      = Number(unitsRow?.total      ?? 0);
    const occupied_units   = Number(unitsRow?.occupied   ?? 0);
    const total_residents  = Number(residentsRow?.total  ?? 0);
    const open_complaints  = Number(complaintsRow?.total ?? 0);
    const pending_payments = Number(paymentsRow?.total   ?? 0);
    const visitors_today   = Number(visitorsRow?.total   ?? 0);
    const active_staff     = Number(staffRow?.total      ?? 0);
    const societies_count  = Number(societiesRow?.total  ?? 1);
    const blocks_count     = Number(blocksRow?.total     ?? 0);
    const occupancy_pct    = total_units > 0
      ? Math.round((occupied_units / total_units) * 100 * 10) / 10
      : 0;

    const total_occupants  = Number(occupantRow?.total_occupants ?? 0);
    const total_members    = Number(membersRow?.total_members    ?? 0);
    const active_leases    = Number(leasesRow?.total             ?? 0);
    const parking_occupied = Number(parkingRow?.total            ?? 0);

    return {
      total_units,
      occupied_units,
      occupancy_pct,
      total_residents,
      open_complaints,
      pending_payments,
      visitors_today,
      active_staff,
      societies_count,
      blocks_count,
      total_owners:           Number(residentTypesRow?.owners  ?? 0),
      total_tenants:          Number(residentTypesRow?.tenants ?? 0),
      vacant_units:           total_units - occupied_units,
      total_occupants,
      total_members,
      active_leases,
      parking_occupied,
      avg_occupancy_per_unit: occupied_units > 0
        ? Math.round((total_occupants / occupied_units) * 10) / 10
        : 0,
    };
  };
}

module.exports = statsService;
