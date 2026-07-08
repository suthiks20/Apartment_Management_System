exports.up = knex => {
  return knex.schema.hasTable('pets').then(exists => {
    if (exists) return false;
    return knex.schema.createTable('pets', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('resident_id').notNullable()
        .references('id').inTable('residents').onDelete('CASCADE');
      table.integer('unit_id').notNullable()
        .references('unit_id').inTable('units');
      table.integer('society_id').notNullable()
        .references('society_id').inTable('societies');
      table.string('pet_name', 80).notNullable();
      table.string('species', 30).notNullable();
      table.string('breed', 80).nullable();
      table.date('vaccination_date').nullable();
      table.string('vaccine_cert_url', 500).nullable();
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('resident_id');
      table.index('unit_id');
      table.index('society_id');
    });
  });
};

exports.down = knex => knex.schema.dropTableIfExists('pets');
