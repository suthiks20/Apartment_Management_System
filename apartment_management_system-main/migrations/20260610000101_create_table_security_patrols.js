exports.up = async function (knex) {
  await knex.schema.createTable("security_patrols", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable().references("society_id").inTable("societies").index();
    table.uuid("guard_id").notNullable();
    table.string("patrol_status", 20).notNullable().defaultTo("IN_PROGRESS");
    table.integer("total_points").notNullable().defaultTo(0);
    table.integer("scanned_points").notNullable().defaultTo(0);
    table.decimal("completion_pct", 5, 2).notNullable().defaultTo(0);
    table.timestamp("started_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("completed_at").nullable();
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
    table.index(["society_id", "guard_id"]);
    table.index(["society_id", "patrol_status"]);
    table.index(["started_at"]);
  });
};
