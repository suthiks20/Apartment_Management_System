exports.up = async function (knex) {
  const exists = await knex.schema.hasTable("sos_alerts");
  if (!exists) return;

  const hasReportedBy = await knex.schema.hasColumn("sos_alerts", "reported_by");
  if (hasReportedBy) return;

  await knex.schema.alterTable("sos_alerts", table => {
    table.string("reported_by", 150).nullable();
  });
};

exports.down = async function (knex) {
  const exists = await knex.schema.hasTable("sos_alerts");
  if (!exists) return;

  const hasReportedBy = await knex.schema.hasColumn("sos_alerts", "reported_by");
  if (!hasReportedBy) return;

  await knex.schema.alterTable("sos_alerts", table => {
    table.dropColumn("reported_by");
  });
};