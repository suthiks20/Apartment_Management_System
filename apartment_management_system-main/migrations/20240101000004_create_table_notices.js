/**
 * M8 — Communication (Notices & Announcements)
 * FRD Tables: notices, notice_reads, polls, poll_options, poll_responses
 * TODO: Add notice_reads, polls tables from FRD §M8
 */
exports.up = function (knex) {
  return knex.schema.createTable("notices", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("title", 255).notNullable();
    table.text("description").notNullable();
    table.uuid("created_by").notNullable();
    table.string("notice_type", 30).defaultTo("GENERAL"); // GENERAL/EMERGENCY/MAINTENANCE
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("notices");
};
