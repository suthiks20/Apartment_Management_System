exports.up = async function (knex) {
  await knex.schema.dropTableIfExists("visitors");
  await knex.schema.createTable("visitors", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().references("society_id").inTable("societies").index();
    table.integer("unit_id").nullable().references("unit_id").inTable("units").index();
    table.uuid("resident_id").nullable().references("id").inTable("residents").index();
    table.string("visitor_name", 150).notNullable();
    table.string("visitor_mobile", 15).nullable();
    table.string("visitor_type", 30).notNullable();
    table.string("purpose", 200).nullable();
    table.boolean("pre_approved").notNullable().defaultTo(false);
    table.specificType("otp", "CHAR(6)").nullable();
    table.timestamp("otp_expires_at").nullable();
    table.string("qr_token", 512).nullable().unique();
    table.timestamp("qr_expires_at").nullable();
    table.timestamp("check_in_at").nullable();
    table.timestamp("check_out_at").nullable();
    table.uuid("guard_id").nullable();
    table.string("vehicle_number", 20).nullable();
    table.string("photo_url", 500).nullable();
    table.string("id_proof_type", 30).nullable();
    table.string("id_proof_number", 50).nullable();
    table.boolean("is_blacklisted").notNullable().defaultTo(false);
    table.text("blacklist_reason").nullable();
    table.uuid("invite_id").nullable();
    table.string("status", 20).notNullable().defaultTo("PENDING");
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("deleted_at").nullable();
    table.uuid("created_by").nullable();
    table.uuid("updated_by").nullable();

    table.index(["status"]);
    table.index(["check_in_at"]);
    table.index(["visitor_type"]);
    table.index(["invite_id"]);
    table.index(["society_id", "status"]);
    table.index(["society_id", "check_in_at"]);
    table.index(["society_id", "unit_id"]);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("visitors");
};
