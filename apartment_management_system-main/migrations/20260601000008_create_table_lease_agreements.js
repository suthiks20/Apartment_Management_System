exports.up = knex => {
  return knex.schema.hasTable('lease_agreements').then(exists => {
    if (exists) return false;
    return knex.schema.createTable('lease_agreements', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('unit_id').notNullable()
        .references('unit_id').inTable('units');
      table.integer('society_id').notNullable()
        .references('society_id').inTable('societies');
      table.uuid('owner_resident_id').notNullable()
        .references('id').inTable('residents');
      table.uuid('tenant_resident_id').notNullable()
        .references('id').inTable('residents');
      table.date('lease_start').notNullable();
      table.date('lease_end').notNullable();
      table.decimal('monthly_rent', 12, 2).notNullable();
      table.decimal('security_deposit', 12, 2).nullable();
      table.string('agreement_url', 500).nullable();
      table.string('status', 20).defaultTo('ACTIVE');
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('unit_id');
      table.index('society_id');
      table.index('owner_resident_id');
      table.index('tenant_resident_id');
      table.index('status');
    });
  });
};

exports.down = knex => knex.schema.dropTableIfExists('lease_agreements');
