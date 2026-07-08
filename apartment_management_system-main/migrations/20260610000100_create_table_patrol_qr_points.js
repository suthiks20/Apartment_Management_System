exports.up = async function (knex) {
  await knex.schema.createTable("patrol_qr_points", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().references("society_id").inTable("societies").index();
    table.string("block_name", 100).notNullable();
    table.integer("floor_number").notNullable();
    table.string("label", 150).notNullable();
    table.text("qr_payload").notNullable();
    table.string("qr_secret", 64).notNullable();
    table.decimal("latitude", 10, 7).notNullable();
    table.decimal("longitude", 10, 7).notNullable();
    table.integer("allowed_radius_meters").notNullable().defaultTo(30);
    table.string("route_name", 150).nullable();
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.uuid("created_by").nullable();
    table.uuid("updated_by").nullable();
    table.index(["society_id", "block_name", "floor_number"]);
    table.index(["society_id", "is_active"]);
  });
};
