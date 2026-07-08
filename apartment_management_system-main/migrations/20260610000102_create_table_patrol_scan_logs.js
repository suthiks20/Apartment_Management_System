exports.up = async function (knex) {
  await knex.schema.createTable("patrol_scan_logs", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("patrol_id").notNullable().references("id").inTable("security_patrols").onDelete("CASCADE").index();
    table.uuid("qr_point_id").notNullable().references("id").inTable("patrol_qr_points").index();
    table.integer("society_id").notNullable().index();
    table.uuid("guard_id").notNullable();
    table.decimal("scan_latitude", 10, 7).nullable();
    table.decimal("scan_longitude", 10, 7).nullable();
    table.decimal("distance_meters", 8, 2).nullable();
    table.boolean("geo_verified").notNullable().defaultTo(false);
    table.string("device_fingerprint", 200).nullable();
    table.string("scan_status", 20).notNullable().defaultTo("SUCCESS");
    table.text("rejection_reason").nullable();
    table.timestamp("scanned_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.index(["patrol_id", "qr_point_id"]);
    table.index(["society_id", "guard_id", "scanned_at"]);
    table.index(["qr_point_id", "scanned_at"]);
  });
};
