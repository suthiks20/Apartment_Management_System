exports.up = async function (knex) {
  const exists = await knex.schema.hasTable("visitor_passes");
  if (exists) return;
  await knex.schema.createTable("visitor_passes", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().references("society_id").inTable("societies").index();
    table.integer("unit_id").notNullable().references("unit_id").inTable("units").index();
    table.uuid("resident_id").notNullable().references("id").inTable("residents").index();
    table.string("visitor_name", 150).notNullable();
    table.string("visitor_mobile", 15).nullable();
    table.date("valid_from").notNullable();
    table.date("valid_until").notNullable();
    table.jsonb("allowed_days").notNullable().defaultTo(JSON.stringify(["MON","TUE","WED","THU","FRI","SAT","SUN"]));
    table.time("allowed_time_from").nullable();
    table.time("allowed_time_to").nullable();
    table.string("qr_token", 512).nullable().unique();
    table.string("pass_purpose", 200).nullable();
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("deleted_at").nullable();
    table.uuid("created_by").nullable();
    table.uuid("updated_by").nullable();

    table.index(["is_active"]);
    table.index(["valid_until"]);
    table.index(["society_id", "is_active"]);
    table.index(["society_id", "unit_id"]);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("visitor_passes");
};
