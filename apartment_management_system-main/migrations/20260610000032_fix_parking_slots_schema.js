exports.up = async knex => {
  // Add missing parking_status column
  const hasStatus = await knex.schema.hasColumn('parking_slots', 'parking_status');
  if (!hasStatus) {
    await knex.schema.alterTable('parking_slots', t => {
      t.string('parking_status', 30).notNullable().defaultTo('AVAILABLE');
    });
  }

  // If table is empty, recreate with correct integer FK types for society_id/block_id/unit_id
  const count = await knex('parking_slots').count('* as n').first();
  if (Number(count.n) === 0) {
    await knex.schema.dropTableIfExists('parking_assignments');
    await knex.schema.dropTableIfExists('parking_slots');

    await knex.schema.createTable('parking_slots', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable().references('society_id').inTable('societies');
      table.integer('block_id').nullable().references('block_id').inTable('blocks');
      table.integer('unit_id').nullable().references('unit_id').inTable('units');
      table.string('slot_code', 20).notNullable();
      table.string('slot_type', 20).notNullable().defaultTo('CAR');
      table.string('parking_status', 30).notNullable().defaultTo('AVAILABLE');
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
    });

    await knex.schema.createTable('parking_assignments', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('parking_slot_id').notNullable().references('id').inTable('parking_slots').onDelete('CASCADE');
      table.uuid('vehicle_id').notNullable().references('id').inTable('vehicles').onDelete('CASCADE');
      table.uuid('resident_id').notNullable().references('resident_id').inTable('residents').onDelete('CASCADE');
      table.timestamp('assigned_at').defaultTo(knex.fn.now());
      table.timestamp('released_at').nullable();
      table.boolean('is_active').defaultTo(true);
    });

    await knex.raw(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_parking_slots_society_slotcode
      ON parking_slots(society_id, slot_code)
    `);
    await knex.raw(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_parking_assign_active_slot
      ON parking_assignments(parking_slot_id)
      WHERE released_at IS NULL
    `);
    await knex.raw(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_parking_assign_active_vehicle
      ON parking_assignments(vehicle_id)
      WHERE released_at IS NULL
    `);
  }
};

exports.down = async knex => {
  await knex.schema.dropTableIfExists('parking_assignments');
  await knex.schema.dropTableIfExists('parking_slots');
};
