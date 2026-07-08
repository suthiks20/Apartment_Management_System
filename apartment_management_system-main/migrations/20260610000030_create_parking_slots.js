exports.up = async knex => {
  const exists = await knex.schema.hasTable('parking_slots');

  if (!exists) {
    // Enable pgcrypto extension safely
    await knex.raw(`
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";
    `);

    await knex.schema.createTable('parking_slots', table => {
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));

      table.uuid('society_id').notNullable();
      table.uuid('block_id').nullable();
      table.uuid('unit_id').nullable();

      table.string('slot_code').notNullable();
      table.string('slot_type').notNullable();

      table.boolean('is_active').defaultTo(true);

      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').nullable();
    });

    await knex.schema.createTable('parking_assignments', table => {
      table
        .uuid('id')
        .primary()
        .defaultTo(knex.raw('gen_random_uuid()'));

      table
        .uuid('parking_slot_id')
        .notNullable()
        .references('id')
        .inTable('parking_slots')
        .onDelete('CASCADE');

      table
        .uuid('vehicle_id')
        .notNullable()
        .references('id')
        .inTable('vehicles')
        .onDelete('CASCADE');

      table
        .uuid('resident_id')
        .notNullable()
        .references('id')
        .inTable('residents')
        .onDelete('CASCADE');

      table.timestamp('assigned_at').defaultTo(knex.fn.now());
      table.timestamp('released_at').nullable();

      table.boolean('is_active').defaultTo(true);
    });

    await knex.schema.raw(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_parking_slots_society_slotcode
      ON parking_slots(society_id, slot_code)
    `);

    await knex.schema.raw(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_parking_assign_active_slot
      ON parking_assignments(parking_slot_id)
      WHERE released_at IS NULL
    `);

    await knex.schema.raw(`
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