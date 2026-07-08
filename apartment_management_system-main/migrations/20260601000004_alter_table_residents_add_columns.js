exports.up = async knex => {
  const hasCol = col => knex.schema.hasColumn('residents', col);
  if (!await hasCol('gender')) {
    await knex.schema.alterTable('residents', table => {
      table.string('gender', 10).nullable();
      table.date('date_of_birth').nullable();
      table.string('id_proof_type', 30).nullable();
      table.string('id_proof_number', 500).nullable();
      table.string('mobile_secondary', 15).nullable();
      table.string('profile_photo_url', 500).nullable();
      table.string('fcm_token', 512).nullable();
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
    });
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_residents_society_id ON residents(society_id)');
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_residents_unit_id ON residents(unit_id)');
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_residents_resident_type ON residents(resident_type)');
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_residents_is_active ON residents(is_active)');
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_residents_mobile_primary ON residents(mobile_primary)');
  }
};

exports.down = async knex => {
  await knex.schema.alterTable('residents', table => {
    table.dropColumn('gender');
    table.dropColumn('date_of_birth');
    table.dropColumn('id_proof_type');
    table.dropColumn('id_proof_number');
    table.dropColumn('mobile_secondary');
    table.dropColumn('profile_photo_url');
    table.dropColumn('fcm_token');
    table.dropColumn('deleted_at');
    table.dropColumn('created_by');
    table.dropColumn('updated_by');
  });
};
