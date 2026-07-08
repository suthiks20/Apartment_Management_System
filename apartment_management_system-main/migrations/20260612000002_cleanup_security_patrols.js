exports.up = async function (knex) {
  if (!(await knex.schema.hasTable("security_patrols"))) {
    return;
  }

  // Fix patrol sessions that were marked ACTIVE but already have a completed_at timestamp.
  await knex.raw(`
    UPDATE security_patrols
    SET patrol_status = 'COMPLETED', updated_at = now()
    WHERE patrol_status = 'ACTIVE' AND completed_at IS NOT NULL
  `);
};

exports.down = async function () {
  // This cleanup migration is intentionally irreversible.
};