exports.up = async knex => {
  const hasCol = col => knex.schema.hasColumn('units', col);
  if (!await hasCol('super_built_up')) {
    await knex.schema.alterTable('units', table => {
      table.decimal('super_built_up', 8, 2).nullable();
      table.decimal('carpet_area', 8, 2).nullable();
      table.boolean('is_commercial').defaultTo(false);
      table.integer('parking_slots').defaultTo(0);
      table.timestamp('updated_at').defaultTo(knex.fn.now()).nullable();
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
    });
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_units_society_id ON units(society_id)');
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_units_block_id ON units(block_id)');
    await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_units_ownership_type ON units(ownership_type)');
  }
};

exports.down = async knex => {
  await knex.schema.alterTable('units', table => {
    table.dropColumn('super_built_up');
    table.dropColumn('carpet_area');
    table.dropColumn('is_commercial');
    table.dropColumn('parking_slots');
    table.dropColumn('updated_at');
    table.dropColumn('deleted_at');
    table.dropColumn('created_by');
    table.dropColumn('updated_by');
  });
};
