exports.up = async knex => {
  const hasColumn = await knex.schema.hasColumn('staff', 'department');
  if (!hasColumn) {
    await knex.schema.alterTable('staff', table => {
      // Operational department the staff member belongs to (e.g. Housekeeping, Security).
      // Corresponds to the department dropdown in StaffAdminFlow and designation in StaffMemberFlow.
      table.string('department', 50).nullable();
      table.index('department', 'idx_staff_department');
    });
  }
};

exports.down = async knex => {
  const hasColumn = await knex.schema.hasColumn('staff', 'department');
  if (hasColumn) {
    await knex.schema.alterTable('staff', table => {
      table.dropIndex('department', 'idx_staff_department');
      table.dropColumn('department');
    });
  }
};
