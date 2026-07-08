exports.up = async knex => {
  const hasCol = col => knex.schema.hasColumn('blocks', col);
  if (!await hasCol('description')) {
    await knex.schema.alterTable('blocks', table => {
      table.text('description').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now()).nullable();
      table.timestamp('updated_at').defaultTo(knex.fn.now()).nullable();
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
    });
  }
};

exports.down = async knex => {
  await knex.schema.alterTable('blocks', table => {
    table.dropColumn('description');
    table.dropColumn('created_at');
    table.dropColumn('updated_at');
    table.dropColumn('deleted_at');
    table.dropColumn('created_by');
    table.dropColumn('updated_by');
  });
};
