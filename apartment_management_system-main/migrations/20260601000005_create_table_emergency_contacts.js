exports.up = knex => {
  return knex.schema.hasTable('emergency_contacts').then(exists => {
    if (exists) return false;
    return knex.schema.createTable('emergency_contacts', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('resident_id').notNullable()
        .references('id').inTable('residents').onDelete('CASCADE');
      table.integer('society_id').notNullable()
        .references('society_id').inTable('societies');
      table.string('contact_name', 150).notNullable();
      table.string('relationship', 50).notNullable();
      table.string('mobile', 15).notNullable();
      table.boolean('is_primary').defaultTo(false);
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('resident_id');
      table.index('society_id');
    });
  });
};

exports.down = knex => knex.schema.dropTableIfExists('emergency_contacts');
