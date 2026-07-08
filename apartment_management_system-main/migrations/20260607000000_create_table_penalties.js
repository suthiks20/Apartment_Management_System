exports.up = async knex => {
  const hasPenalties = await knex.schema.hasTable('penalties');
  if (!hasPenalties) {
    await knex.schema.createTable('penalties', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable().references('society_id').inTable('societies');
      table.integer('unit_id').notNullable().references('unit_id').inTable('units');
      table.date('applied_date').notNullable();
      table.string('reason', 300).notNullable();
      table.decimal('amount', 12, 2).notNullable();
      table.string('status', 20).notNullable().defaultTo('OVERDUE');
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('society_id');
      table.index('unit_id');
      table.index('applied_date');
      table.index('status');
      table.index('is_active');
      table.index(['society_id', 'status', 'applied_date']);
    });
  }
};

exports.down = async knex => {
  await knex.schema.dropTableIfExists('penalties');
};
