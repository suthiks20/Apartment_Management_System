/**
 * M5 — Amenity Booking
 * FRD Tables: amenities, amenity_slots, amenity_bookings
 * TODO: Add amenity_slots and bookings tables from FRD §M5
 */
exports.up = function (knex) {
  return knex.schema.createTable("amenities", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable();
    table.string("name", 150).notNullable(); // Clubhouse, Gym, Party Hall
    table.text("description").nullable();
    table.boolean("is_active").defaultTo(true);
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("amenities");
};
