exports.up = async function (knex) {
  // Create family_members table
  const exists = await knex.schema.hasTable('family_members');
  if (!exists) {
    await knex.schema.createTable('family_members', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('resident_id').notNullable().references('id').inTable('residents').onDelete('CASCADE');
      table.string('name', 150).notNullable();
      table.string('relation', 50).nullable();
      table.integer('age').nullable();
      table.string('phone', 20).nullable();
      table.string('occupation', 120).nullable();
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
    });

    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_family_members_resident_id ON family_members(resident_id)');
  }

  // Add owner_resident_id and occupancy_status to residents if missing
  const hasOwnerRef = await knex.schema.hasColumn('residents', 'owner_resident_id');
  if (!hasOwnerRef) {
    await knex.schema.alterTable('residents', table => {
      table.uuid('owner_resident_id').nullable().references('id').inTable('residents');
      table.string('occupancy_status', 30).nullable();
    });

    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_residents_owner_resident_id ON residents(owner_resident_id)');
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_residents_occupancy_status ON residents(occupancy_status)');
  }
};

exports.down = async function (knex) {
  const hasOwnerRef = await knex.schema.hasColumn('residents', 'owner_resident_id');
  if (hasOwnerRef) {
    await knex.schema.alterTable('residents', table => {
      table.dropColumn('owner_resident_id');
      table.dropColumn('occupancy_status');
    });
  }

  await knex.schema.dropTableIfExists('family_members');
};