exports.up = knex => {
  return knex.schema.hasTable('complaint_categories').then(exists => {
    if (exists) return false;
    return knex.schema.createTable('complaint_categories', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable();
      table.string('category_name', 100).notNullable();
      table.integer('sla_hours').notNullable().defaultTo(48);
      table.integer('escalation_hours').notNullable().defaultTo(72);
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('society_id');
      table.index('is_active');
    });
  });
};

exports.down = knex => knex.schema.dropTableIfExists('complaint_categories');
