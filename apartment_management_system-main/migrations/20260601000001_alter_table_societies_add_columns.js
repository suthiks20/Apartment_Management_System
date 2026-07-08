exports.up = async knex => {
  const hasCol = col => knex.schema.hasColumn('societies', col);
  if (!await hasCol('address_line1')) {
    await knex.schema.alterTable('societies', table => {
      table.string('address_line1', 200).nullable();
      table.string('address_line2', 200).nullable();
      table.string('gst_number', 20).nullable();
      table.string('pan_number', 10).nullable();
      table.integer('total_units').defaultTo(0);
      table.date('established_date').nullable();
      table.string('logo_url', 500).nullable();
    });
  }
};

exports.down = async knex => {
  await knex.schema.alterTable('societies', table => {
    table.dropColumn('address_line1');
    table.dropColumn('address_line2');
    table.dropColumn('gst_number');
    table.dropColumn('pan_number');
    table.dropColumn('total_units');
    table.dropColumn('established_date');
    table.dropColumn('logo_url');
  });
};
