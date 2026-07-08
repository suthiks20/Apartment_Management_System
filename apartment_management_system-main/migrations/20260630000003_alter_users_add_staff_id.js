exports.up = async knex => {
  const hasColumn = await knex.schema.hasColumn('users', 'staff_id');
  if (!hasColumn) {
    await knex.schema.alterTable('users', table => {
      // Links an auth user account to their staff record.
      // Nullable: residents and admin users have no staff record.
      table.uuid('staff_id').nullable().references('id').inTable('staff').onDelete('SET NULL');
      table.index('staff_id', 'idx_users_staff_id');
    });
  }
};

exports.down = async knex => {
  const hasColumn = await knex.schema.hasColumn('users', 'staff_id');
  if (hasColumn) {
    await knex.schema.alterTable('users', table => {
      table.dropIndex('staff_id', 'idx_users_staff_id');
      table.dropColumn('staff_id');
    });
  }
};
