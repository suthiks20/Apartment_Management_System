/**
 * M3 — Complaint & Maintenance
 * FRD Tables: complaints (+ complaint_assignments, complaint_ratings)
 * TODO: Add complaint_assignments and complaint_ratings tables from FRD §M3
 */
exports.up = function (knex) {
  return knex.schema.createTable("complaints", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("resident_id").notNullable();
    table.string("title", 255).notNullable();
    table.text("description").notNullable();
    table.string("priority", 20).defaultTo("medium"); // low/medium/high
    table.string("status", 30).defaultTo("open"); // open/in_progress/resolved/closed
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("complaints");
};
