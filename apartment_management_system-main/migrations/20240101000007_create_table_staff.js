/**
 * M6 — Staff & Vendor Management
 * FRD Tables: vendors, vendor_contracts, staff_members
 * TODO: Add vendor_contracts table from FRD §M6
 */
exports.up = function (knex) {
  return knex.schema.createTable("staff", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable();
    table.string("name", 150).notNullable();
    table.string("role", 50).notNullable(); // SECURITY/HOUSEKEEPING/MAINTENANCE/VENDOR
    table.string("mobile", 15).notNullable();
    table.boolean("is_active").defaultTo(true);
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("staff");
};
