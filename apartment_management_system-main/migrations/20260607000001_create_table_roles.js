exports.up = knex =>
  knex.schema.hasTable('roles').then(exists => {
    if (exists) return;
    return knex.schema.createTable('roles', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.string('name', 100).notNullable().unique();
      table.string('description', 255).nullable();
      table.jsonb('permissions').notNullable().defaultTo('[]');
      table.boolean('is_system').notNullable().defaultTo(false);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.uuid('created_by').nullable();
      table.index('name');
    });
  });

exports.down = knex => knex.schema.dropTableIfExists('roles');
