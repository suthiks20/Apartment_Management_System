exports.up = async function (knex) {
  const exists = await knex.schema.hasTable("delivery_entries");
  if (exists) return;
  await knex.schema.createTable("delivery_entries", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().references("society_id").inTable("societies").index();
    table.integer("unit_id").notNullable().references("unit_id").inTable("units").index();
    table.uuid("resident_id").nullable().references("id").inTable("residents").index();
    table.string("delivery_type", 30).notNullable();
    table.string("delivery_from", 150).nullable();
    table.string("tracking_number", 100).nullable();
    table.string("delivered_by_name", 100).nullable();
    table.string("delivered_by_mobile", 15).nullable();
    table.string("vehicle_number", 20).nullable();
    table.string("photo_url", 500).nullable();
    table.timestamp("received_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("delivered_to_resident_at").nullable();
    table.uuid("guard_id").nullable();
    table.string("status", 20).notNullable().defaultTo("RECEIVED");
    table.text("delivery_notes").nullable();
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("deleted_at").nullable();
    table.uuid("created_by").nullable();
    table.uuid("updated_by").nullable();

    table.index(["status"]);
    table.index(["delivery_type"]);
    table.index(["received_at"]);
    table.index(["society_id", "status"]);
    table.index(["society_id", "received_at"]);
    table.index(["society_id", "unit_id"]);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("delivery_entries");
};
