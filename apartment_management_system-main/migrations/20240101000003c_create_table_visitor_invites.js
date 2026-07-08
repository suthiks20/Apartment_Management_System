exports.up = async function (knex) {
  const exists = await knex.schema.hasTable("visitor_invites");
  if (exists) return;
  await knex.schema.createTable("visitor_invites", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().references("society_id").inTable("societies").index();
    table.integer("unit_id").notNullable().references("unit_id").inTable("units").index();
    table.uuid("resident_id").notNullable().references("id").inTable("residents").index();
    table.string("visitor_name", 100).notNullable();
    table.string("visitor_mobile", 15).notNullable();
    table.date("expected_date").notNullable();
    table.time("expected_time").nullable();
    table.string("purpose", 200).nullable();
    table.specificType("otp", "CHAR(6)").nullable();
    table.string("qr_code_url", 500).nullable();
    table.string("status", 20).notNullable().defaultTo("PENDING");
    table.timestamp("valid_from").nullable();
    table.timestamp("valid_until").nullable();
    table.text("revoke_reason").nullable();
    table.uuid("revoked_by").nullable();
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("deleted_at").nullable();
    table.uuid("created_by").nullable();
    table.uuid("updated_by").nullable();

    table.index(["status"]);
    table.index(["expected_date"]);
    table.index(["society_id", "expected_date"]);
    table.index(["society_id", "status"]);
    table.index(["society_id", "unit_id"]);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("visitor_invites");
};
