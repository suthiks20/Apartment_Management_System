exports.up = knex => {
  return knex.schema.hasTable('vehicles').then(exists => {
    if (exists) return false;
    return knex.schema.createTable('vehicles', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('resident_id').notNullable()
        .references('id').inTable('residents').onDelete('CASCADE');
      table.integer('unit_id').notNullable()
        .references('unit_id').inTable('units');
      table.integer('society_id').notNullable()
        .references('society_id').inTable('societies');
      table.string('vehicle_type', 20).notNullable();
      table.string('make', 80).nullable();
      table.string('model', 80).nullable();
      table.string('color', 40).nullable();
      table.string('registration_no', 20).notNullable();
      table.string('rc_url', 500).nullable();
      table.string('parking_slot', 20).nullable();
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('resident_id');
      table.index('unit_id');
      table.index('society_id');
      table.index('registration_no');
    });
  });
};

exports.down = knex => knex.schema.dropTableIfExists('vehicles');
