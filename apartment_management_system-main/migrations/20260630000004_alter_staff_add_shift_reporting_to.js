exports.up = async knex => {
  const hasShift = await knex.schema.hasColumn('staff', 'shift');
  if (!hasShift) {
    await knex.schema.alterTable('staff', table => {
      table.string('shift', 30).nullable();
    });
  }
  const hasReportingTo = await knex.schema.hasColumn('staff', 'reporting_to');
  if (!hasReportingTo) {
    await knex.schema.alterTable('staff', table => {
      table.string('reporting_to', 150).nullable();
    });
  }
};

exports.down = async knex => {
  const hasShift = await knex.schema.hasColumn('staff', 'shift');
  if (hasShift) {
    await knex.schema.alterTable('staff', table => { table.dropColumn('shift'); });
  }
  const hasReportingTo = await knex.schema.hasColumn('staff', 'reporting_to');
  if (hasReportingTo) {
    await knex.schema.alterTable('staff', table => { table.dropColumn('reporting_to'); });
  }
};
