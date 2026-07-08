exports.up = async function (knex) {
  await knex.schema.createTable("patrol_fraud_flags", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().index();
    table.uuid("guard_id").notNullable().index();
    table.uuid("qr_point_id").nullable();
    table.string("flag_type", 50).notNullable();
    table.text("details").nullable();
    table.timestamp("flagged_at").notNullable().defaultTo(knex.fn.now());
    table.boolean("is_reviewed").notNullable().defaultTo(false);
    table.uuid("reviewed_by").nullable();
    table.timestamp("reviewed_at").nullable();
    table.index(["society_id", "flagged_at"]);
    table.index(["society_id", "is_reviewed"]);
  });
};

