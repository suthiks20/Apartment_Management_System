/**
 * Migration: Deduplicate units + add partial unique index on (society_id, unit_number).
 *
 * Deduplication rules:
 *  - Canonical unit = the one with the smallest unit_id (oldest insert)
 *  - All FK references (residents, lease_agreements, vehicles, pets, parking_slots) are
 *    remapped to the canonical unit before the duplicates are soft-deleted.
 *  - The operation runs inside a single transaction so it rolls back atomically on any error.
 *  - Duplicate mappings are logged to a dedup_log table so nothing is silently lost.
 */
exports.up = async knex => {
  // ── 1. Audit table for transparency ─────────────────────────────────────────
  const hasLog = await knex.schema.hasTable('unit_dedup_log');
  if (!hasLog) {
    await knex.schema.createTable('unit_dedup_log', t => {
      t.increments('id');
      t.integer('canonical_unit_id').notNullable();
      t.integer('duplicate_unit_id').notNullable();
      t.integer('society_id');
      t.string('unit_number');
      t.integer('residents_remapped').defaultTo(0);
      t.integer('leases_remapped').defaultTo(0);
      t.integer('vehicles_remapped').defaultTo(0);
      t.integer('pets_remapped').defaultTo(0);
      t.integer('parking_remapped').defaultTo(0);
      t.timestamp('run_at').defaultTo(knex.fn.now());
    });
  }

  // ── 2. Deduplication (transactional) ────────────────────────────────────────
  await knex.transaction(async trx => {
    // Find all groups with more than one non-deleted unit for (society_id, unit_number)
    const dupResult = await trx.raw(`
      SELECT
        society_id,
        unit_number,
        ARRAY_AGG(unit_id ORDER BY unit_id ASC) AS unit_ids
      FROM units
      WHERE deleted_at IS NULL
      GROUP BY society_id, unit_number
      HAVING COUNT(*) > 1
    `);

    const dupGroups = dupResult.rows ?? dupResult;
    if (!dupGroups.length) return; // nothing to do

    for (const group of dupGroups) {
      const [canonical, ...dupes] = group.unit_ids;

      for (const dup of dupes) {
        // Remap each table, counting affected rows for the log
        const rRes = await trx('residents').whereIn('unit_id', [dup]).update({ unit_id: canonical });
        const rLea = await trx('lease_agreements').whereIn('unit_id', [dup]).update({ unit_id: canonical });
        const rVeh = await trx('vehicles').whereIn('unit_id', [dup]).update({ unit_id: canonical });
        const rPet = await trx('pets').whereIn('unit_id', [dup]).update({ unit_id: canonical });

        let rPar = 0;
        try {
          rPar = await trx('parking_slots').whereIn('unit_id', [dup]).update({ unit_id: canonical });
        } catch { /* table may not exist on older deploys */ }

        // Soft-delete the duplicate
        await trx('units').where({ unit_id: dup }).update({
          deleted_at: trx.fn.now(),
          updated_at: trx.fn.now(),
        });

        // Log the mapping
        await trx('unit_dedup_log').insert({
          canonical_unit_id: canonical,
          duplicate_unit_id: dup,
          society_id:         group.society_id,
          unit_number:        group.unit_number,
          residents_remapped: rRes,
          leases_remapped:    rLea,
          vehicles_remapped:  rVeh,
          pets_remapped:      rPet,
          parking_remapped:   rPar,
        });
      }
    }
  });

  // ── 3. Recompute occupancy for all affected canonical units ─────────────────
  // (best-effort; recompute endpoint can also be called manually)
  try {
    const { recomputeUnitOccupancy } = require('../src/modules/commons/helpers');
    const logRows = await knex('unit_dedup_log').distinct('canonical_unit_id');
    for (const row of logRows) {
      await recomputeUnitOccupancy(knex, row.canonical_unit_id).catch(() => {});
    }
  } catch { /* skip if helpers not available */ }

  // ── 4. Partial unique index — prevents future duplicates ────────────────────
  await knex.raw(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_units_society_unit_number_unique
    ON units(society_id, unit_number)
    WHERE deleted_at IS NULL
  `);
};

exports.down = async knex => {
  await knex.raw('DROP INDEX IF EXISTS idx_units_society_unit_number_unique');
  await knex.schema.dropTableIfExists('unit_dedup_log');
};
