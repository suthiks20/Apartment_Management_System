function timelineHandler(fastify) {
  return async (request, reply) => {
    const knex = await fastify.knex;
    const { id } = request.params;

    const [leases, complaints, vehicles, pets, resident] = await Promise.all([
      knex('lease_agreements')
        .where(fn => fn.where('owner_resident_id', id).orWhere('tenant_resident_id', id))
        .whereNull('deleted_at')
        .select('id', 'lease_start', 'lease_end', 'status', 'rent_amount as monthly_rent', 'created_at')
        .orderBy('lease_start', 'desc'),

      knex('complaints')
        .where('raised_by', id)
        .whereNull('deleted_at')
        .select('id', 'title', 'status', 'priority', 'created_at', 'resolved_at')
        .orderBy('created_at', 'desc')
        .limit(20),

      knex('vehicles')
        .where('resident_id', id)
        .whereNull('deleted_at')
        .select('vehicle_id', 'vehicle_number', 'vehicle_type', 'created_at')
        .orderBy('created_at', 'desc')
        .catch(() => []),

      knex('pets')
        .where('resident_id', id)
        .whereNull('deleted_at')
        .select('pet_id', 'pet_name', 'species', 'created_at')
        .orderBy('created_at', 'desc')
        .catch(() => []),

      knex('residents as r')
        .join('units as u', 'r.unit_id', 'u.unit_id')
        .join('blocks as b', 'u.block_id', 'b.block_id')
        .where('r.resident_id', id)
        .select(knex.raw('r.resident_id::text AS id'), 'r.full_name', 'r.resident_type', 'r.move_in_date', 'r.move_out_date',
                'r.created_at', 'u.unit_number', 'b.block_name')
        .first(),
    ]);

    if (!resident) {
      return reply.code(404).send({ error: true, message: 'Resident not found' });
    }

    const events = [];

    events.push({
      type: 'REGISTRATION',
      date: resident.move_in_date || resident.created_at,
      title: `Resident registered — ${resident.block_name} / ${resident.unit_number}`,
      detail: { resident_type: resident.resident_type }
    });

    for (const l of leases) {
      events.push({ type: 'LEASE_START', date: l.lease_start, title: 'Lease started', detail: { status: l.status, monthly_rent: l.monthly_rent } });
      if (l.lease_end) {
        events.push({ type: 'LEASE_END', date: l.lease_end, title: 'Lease ended / expires', detail: { status: l.status } });
      }
    }

    for (const c of complaints) {
      events.push({ type: 'COMPLAINT_RAISED', date: c.created_at, title: `Complaint: ${c.title}`, detail: { status: c.status, priority: c.priority } });
      if (c.resolved_at) {
        events.push({ type: 'COMPLAINT_RESOLVED', date: c.resolved_at, title: `Complaint resolved: ${c.title}`, detail: { status: c.status } });
      }
    }

    for (const v of vehicles) {
      events.push({ type: 'VEHICLE_ADDED', date: v.created_at, title: `Vehicle added: ${v.vehicle_number}`, detail: { vehicle_type: v.vehicle_type } });
    }

    for (const p of pets) {
      events.push({ type: 'PET_ADDED', date: p.created_at, title: `Pet added: ${p.pet_name}`, detail: { species: p.species } });
    }

    if (resident.move_out_date) {
      events.push({ type: 'MOVE_OUT', date: resident.move_out_date, title: 'Move-out recorded', detail: {} });
    }

    events.sort((a, b) => new Date(b.date) - new Date(a.date));

    return reply.code(200).send({ resident, events });
  };
}

module.exports = timelineHandler;
