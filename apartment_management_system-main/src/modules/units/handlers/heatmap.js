function heatmapHandler(fastify) {
  return async (request, reply) => {
    const knex = await fastify.knex;

    let society_id = request.query.society_id ?? request.user.society_id;
    if (!society_id) {
      const first = await knex('societies').select('society_id').orderBy('society_id').first();
      society_id = first?.society_id ?? 1;
    }

    const units = await knex('units as u')
      .join('blocks as b', 'u.block_id', 'b.block_id')
      .leftJoin(
        knex('residents').where('is_active', true).whereNull('deleted_at')
          .distinctOn('unit_id')
          .select('unit_id', knex.raw('full_name as primary_resident'))
          .orderBy('unit_id', 'asc')
          .orderBy('created_at', 'asc')
          .as('pr'),
        'pr.unit_id', 'u.unit_id'
      )
      .where('u.society_id', society_id)
      .whereNull('u.deleted_at')
      .select(
        'u.unit_id',
        'u.unit_number',
        'u.unit_type',
        'u.floor_number',
        'u.occupancy_status',
        'u.occupant_count',
        'b.block_id',
        'b.block_name',
        'pr.primary_resident',
        knex.raw(`
          CASE
            WHEN pr.primary_resident IS NOT NULL THEN true
            ELSE false
          END as is_occupied
        `)
      )
      .orderBy(['b.block_name', 'u.floor_number', 'u.unit_number']);

    // Group by block → floor → units
    const byBlock = {};
    for (const u of units) {
      if (!byBlock[u.block_id]) {
        byBlock[u.block_id] = { block_id: u.block_id, block_name: u.block_name, floors: {} };
      }
      const floor = u.floor_number ?? 0;
      if (!byBlock[u.block_id].floors[floor]) {
        byBlock[u.block_id].floors[floor] = { floor_number: floor, units: [] };
      }
      byBlock[u.block_id].floors[floor].units.push({
        unit_id:          u.unit_id,
        unit_number:      u.unit_number,
        unit_type:        u.unit_type,
        occupancy_status: u.occupancy_status || (u.is_occupied ? 'OWNER_OCCUPIED' : 'VACANT'),
        occupant_count:   u.occupant_count  || 0,
        is_occupied:      u.is_occupied,
        primary_resident: u.primary_resident || null,
      });
    }

    const blocks = Object.values(byBlock).map(b => ({
      ...b,
      floors: Object.values(b.floors).sort((a, z) => a.floor_number - z.floor_number)
    }));

    return reply.code(200).send({ society_id, blocks });
  };
}

module.exports = heatmapHandler;
