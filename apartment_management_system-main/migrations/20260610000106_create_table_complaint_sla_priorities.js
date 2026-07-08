exports.up = knex => {
  return knex.schema.hasTable('complaint_sla_priorities').then(exists => {
    if (exists) return false;
    return knex.schema.createTable('complaint_sla_priorities', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable();
      table.string('priority', 50).notNullable();
      table.integer('hours').notNullable().defaultTo(48);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.unique(['society_id', 'priority']);
      table.index('society_id');
    });
  });
};

exports.down = knex => knex.schema.dropTableIfExists('complaint_sla_priorities');
