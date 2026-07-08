exports.up = async knex => {
  const hasColumn = await knex.schema.hasColumn('users', 'resident_id');
  if (!hasColumn) {
    await knex.schema.alterTable('users', table => {
      // Links an auth user account to their residents record (owner or tenant).
      // Nullable: admin/staff users have no resident record.
      table.uuid('resident_id').nullable().references('resident_id').inTable('residents').onDelete('SET NULL');
      table.index('resident_id', 'idx_users_resident_id');
    });
  }
};

exports.down = async knex => {
  const hasColumn = await knex.schema.hasColumn('users', 'resident_id');
  if (hasColumn) {
    await knex.schema.alterTable('users', table => {
      table.dropIndex('resident_id', 'idx_users_resident_id');
      table.dropColumn('resident_id');
    });
  }
};
