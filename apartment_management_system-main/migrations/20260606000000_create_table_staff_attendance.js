exports.up = function (knex) {
  return knex.schema.createTable("staff_attendance", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable();
    table.uuid("staff_id").notNullable();
    table.date("attendance_date").notNullable();
    table.string("status", 50).notNullable();
    table.timestamp("clock_in_at");
    table.timestamp("clock_out_at");
    table.decimal("latitude", 10, 7);
    table.decimal("longitude", 10, 7);
    table.float("accuracy");
    table.text("notes");
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("staff_attendance");
};
