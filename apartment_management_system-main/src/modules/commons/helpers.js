// Shared helpers for all modules

async function recomputeUnitOccupancy(knex, unitId) {
  if (!knex || !unitId) return;

  const tenantExists = await knex('residents')
    .where({
      unit_id: unitId,
      resident_type: 'TENANT',
      is_active: true,
    })
    .whereNull('deleted_at')
    .first();

  const ownerExists = await knex('residents')
    .where({
      unit_id: unitId,
      resident_type: 'OWNER',
      is_active: true,
    })
    .whereNull('deleted_at')
    .first();

  // FIXED ENUM
  const status = tenantExists
    ? 'TENANT_OCCUPIED'
    : ownerExists
      ? 'OWNER_OCCUPIED'
      : 'VACANT';

  const countRow = await knex('residents')
    .where({
      unit_id: unitId,
      is_active: true,
    })
    .whereNull('deleted_at')
    .sum('member_count as total')
    .first();

  const occupantCount = Math.max(
    0,
    Number(countRow?.total ?? 0)
  );

  const patch = {
    occupancy_status: status,
    occupant_count: occupantCount,
    updated_at: knex.fn.now(),
  };

  try {
    const memberRow = await knex('residents')
      .where({
        unit_id: unitId,
        is_active: true,
      })
      .whereNull('deleted_at')
      .select(
        knex.raw(
          'COALESCE(SUM(adults_count),0) as adults'
        ),
        knex.raw(
          'COALESCE(SUM(children_count),0) as children'
        )
      )
      .first();

    patch.adults_count = Number(
      memberRow?.adults ?? 0
    );

    patch.children_count = Number(
      memberRow?.children ?? 0
    );
  } catch {
    // columns not present yet
  }

  try {
    await knex('units')
      .where({ unit_id: unitId })
      .update(patch);
  } catch {
    const {
      adults_count,
      children_count,
      ...basePatch
    } = patch;

    await knex('units')
      .where({ unit_id: unitId })
      .update(basePatch);
  }
}

module.exports = {
  recomputeUnitOccupancy,
};