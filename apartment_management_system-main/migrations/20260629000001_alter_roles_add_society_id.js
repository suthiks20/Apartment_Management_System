exports.up = async knex => {
  const hasColumn = await knex.schema.hasColumn('roles', 'society_id');
  if (!hasColumn) {
    await knex.schema.alterTable('roles', table => {
      // society_id is nullable: NULL means the role is global (available to all societies)
      table.integer('society_id').nullable().references('society_id').inTable('societies').onDelete('CASCADE');
      table.index('society_id', 'idx_roles_society_id');
    });
  }
};

exports.down = async knex => {
  const hasColumn = await knex.schema.hasColumn('roles', 'society_id');
  if (hasColumn) {
    await knex.schema.alterTable('roles', table => {
      table.dropIndex('society_id', 'idx_roles_society_id');
      table.dropColumn('society_id');
    });
  }
};
