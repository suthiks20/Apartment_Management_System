/**
 * M9 — Meetings & Governance
 * FRD Tables: meetings, meeting_agenda_items, meeting_attendees, meeting_resolutions
 * TODO: Add agenda_items, attendees, resolutions tables from FRD §M9
 */
exports.up = function (knex) {
  return knex.schema.createTable("meetings", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable();
    table.string("title", 255).notNullable();
    table.string("meeting_type", 30).defaultTo("AGM"); // AGM/EGM/COMMITTEE
    table.timestamp("scheduled_at").notNullable();
    table.string("status", 20).defaultTo("scheduled"); // scheduled/in_progress/completed/cancelled
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("meetings");
};
