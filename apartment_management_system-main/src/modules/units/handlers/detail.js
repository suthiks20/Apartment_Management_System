'use strict';

function unitDetailHandler(fastify) {
  return async (request, reply) => {
    const knex = await fastify.knex;
    const { id } = request.params;

    if (!id) return reply.code(400).send({ success: false, errors: ['unit_id is required'] });

    const unitId = Number(id);

    // Fetch unit + block + society
    const unit = await knex('units as u')
      .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
      .leftJoin('societies as s', 'u.society_id', 's.society_id')
      .select(
        'u.unit_id', 'u.unit_number', 'u.unit_type', 'u.floor_number',
        'u.occupancy_status', 'u.occupant_count', 'u.ownership_type',
        'u.parking_slots', 'u.society_id', 'u.block_id',
        'b.block_name', 's.society_name'
      )
      .where('u.unit_id', unitId)
      .first();

    if (!unit) return reply.code(404).send({ success: false, errors: ['Unit not found'] });

    // Fetch owner — try with extended columns first
    let owner = null;
    try {
      owner = await knex('residents')
        .where({ unit_id: unitId, resident_type: 'OWNER' })
        .whereNull('deleted_at')
        .select(
          knex.raw('resident_id::text AS resident_id'),
          'full_name', 'mobile_primary', 'email', 'is_active',
          'move_in_date', 'move_out_date', 'status'
        )
        .orderBy('created_at', 'desc')
        .first();
    } catch {
      owner = await knex('residents')
        .where({ unit_id: unitId, resident_type: 'OWNER' })
        .whereNull('deleted_at')
        .select(
          knex.raw('resident_id::text AS resident_id'),
          'full_name', 'mobile_primary', 'email', 'is_active',
          'move_in_date', 'move_out_date'
        )
        .orderBy('created_at', 'desc')
        .first();
    }

    // Fetch tenant — try extended columns first; fall back if migration hasn't run
    let tenant = null;
    try {
      tenant = await knex('residents')
        .where({ unit_id: unitId, resident_type: 'TENANT', is_active: true })
        .whereNull('deleted_at')
        .select(
          knex.raw('resident_id::text AS resident_id'),
          'full_name', 'mobile_primary', 'email', 'is_active',
          'move_in_date', 'move_out_date', 'member_count', 'adults_count', 'children_count', 'status'
        )
        .orderBy('created_at', 'desc')
        .first();
    } catch {
      tenant = await knex('residents')
        .where({ unit_id: unitId, resident_type: 'TENANT', is_active: true })
        .whereNull('deleted_at')
        .select(
          knex.raw('resident_id::text AS resident_id'),
          'full_name', 'mobile_primary', 'email', 'is_active',
          'move_in_date', 'move_out_date'
        )
        .orderBy('created_at', 'desc')
        .first();
    }

    // Fetch all active residents (family members too)
    let residents = [];
    try {
      residents = await knex('residents')
        .where({ unit_id: unitId, is_active: true })
        .whereNull('deleted_at')
        .select(
          knex.raw('resident_id::text AS resident_id'),
          'full_name', 'resident_type', 'mobile_primary', 'member_count'
        );
    } catch {
      residents = await knex('residents')
        .where({ unit_id: unitId, is_active: true })
        .whereNull('deleted_at')
        .select(
          knex.raw('resident_id::text AS resident_id'),
          'full_name', 'resident_type', 'mobile_primary'
        );
    }

    // Fetch vehicles for this unit
    const vehicles = await knex('vehicles')
      .where({ unit_id: unitId })
      .whereNull('deleted_at')
      .select('id', 'vehicle_type', 'make', 'model', 'color', 'registration_no', 'parking_slot');

    // Fetch pets for this unit
    const pets = await knex('pets')
      .where({ unit_id: unitId })
      .whereNull('deleted_at')
      .select('id', 'pet_name', 'species', 'breed');

    // Fetch active lease
    const lease = await knex('lease_agreements')
      .where({ unit_id: unitId, status: 'ACTIVE', is_active: true })
      .whereNull('deleted_at')
      .select('id', 'lease_start', 'lease_end', 'monthly_rent', 'security_deposit', 'status')
      .orderBy('created_at', 'desc')
      .first();

    // Fetch parking assignments — guard against missing tables
    let parking = [];
    try {
      parking = await knex('parking_slots as ps')
        .leftJoin('parking_assignments as pa', function() {
          this.on('pa.parking_slot_id', 'ps.id').andOn(knex.raw('pa.is_active = true'));
        })
        .where('ps.unit_id', unitId)
        .select('ps.slot_code', 'ps.slot_type', 'ps.parking_status')
        .limit(99999);
    } catch { /* parking tables not yet migrated */ }

    // Normalize occupancy_status
    const statusMap = { TENANT_OCCUPIED: 'RENTED' };
    const occupancyStatus = statusMap[unit.occupancy_status] ?? unit.occupancy_status ?? 'VACANT';

    return reply.code(200).send({
      success: true,
      data: {
        unit_id:          unit.unit_id,
        unit_number:      unit.unit_number,
        unit_type:        unit.unit_type,
        floor_number:     unit.floor_number,
        occupancy_status: occupancyStatus,
        occupant_count:   unit.occupant_count || 0,
        ownership_type:   unit.ownership_type,
        parking_slots:    unit.parking_slots || 0,
        society_id:       unit.society_id,
        block_id:         unit.block_id,
        block_name:       unit.block_name,
        society_name:     unit.society_name,
        owner:            owner ?? null,
        tenant:           tenant ?? null,
        residents:        residents ?? [],
        vehicles:         vehicles ?? [],
        pets:             pets ?? [],
        lease:            lease ?? null,
        parking:          parking ?? [],
      }
    });
  };
}

module.exports = unitDetailHandler;
