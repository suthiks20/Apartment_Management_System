exports.up = async knex => {
  const hasRoleId = await knex.schema.hasColumn('users', 'role_id');
  if (!hasRoleId) {
    await knex.schema.table('users', table => {
      table.uuid('role_id').nullable().references('id').inTable('roles');
      table.index('role_id');
    });
  }
  const hasPermissions = await knex.schema.hasColumn('users', 'permissions');
  if (!hasPermissions) {
    await knex.schema.table('users', table => {
      table.jsonb('permissions').nullable();
    });
  }
};

exports.down = async knex => {
  const hasRoleId = await knex.schema.hasColumn('users', 'role_id');
  if (hasRoleId) {
    await knex.schema.table('users', table => {
      table.dropColumn('role_id');
    });
  }
  const hasPermissions = await knex.schema.hasColumn('users', 'permissions');
  if (hasPermissions) {
    await knex.schema.table('users', table => {
      table.dropColumn('permissions');
    });
  }
};
