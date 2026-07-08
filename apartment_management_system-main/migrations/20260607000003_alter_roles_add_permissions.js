exports.up = async knex => {
  const hasPermissions = await knex.schema.hasColumn('roles', 'permissions');
  if (!hasPermissions) {
    await knex.schema.table('roles', table => {
      table.jsonb('permissions').notNullable().defaultTo('[]');
    });
  }
};

exports.down = async knex => {
  const hasPermissions = await knex.schema.hasColumn('roles', 'permissions');
  if (hasPermissions) {
    await knex.schema.table('roles', table => {
      table.dropColumn('permissions');
    });
  }
};
