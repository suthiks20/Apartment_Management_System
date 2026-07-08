exports.up = async function (knex) {
  const exists = await knex.schema.hasTable("sos_alerts");
  if (exists) return;
  await knex.schema.createTable("sos_alerts", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().references("society_id").inTable("societies").index();
    table.integer("unit_id").notNullable().references("unit_id").inTable("units").index();
    table.uuid("resident_id").notNullable().references("id").inTable("residents").index();
    table.string("reported_by", 150).nullable();
    table.string("alert_type", 30).notNullable();
    table.text("description").nullable();
    table.decimal("latitude", 10, 7).nullable();
    table.decimal("longitude", 10, 7).nullable();
    table.string("status", 20).notNullable().defaultTo("ACTIVE");
    table.uuid("acknowledged_by").nullable();
    table.timestamp("acknowledged_at").nullable();
    table.uuid("resolved_by").nullable();
    table.timestamp("resolved_at").nullable();
    table.text("resolution_notes").nullable();
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("deleted_at").nullable();
    table.uuid("created_by").nullable();
    table.uuid("updated_by").nullable();

    table.index(["status"]);
    table.index(["alert_type"]);
    table.index(["society_id", "status"]);
    table.index(["society_id", "unit_id"]);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("sos_alerts");
};
