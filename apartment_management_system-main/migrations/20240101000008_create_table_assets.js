/**
 * M7 — Asset & Inventory Management
 * FRD Tables: assets, asset_maintenance_logs, inventory_items, inventory_transactions
 * TODO: Add maintenance_logs and inventory tables from FRD §M7
 */
exports.up = function (knex) {
  return knex.schema.createTable("assets", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable();
    table.string("asset_name", 150).notNullable(); // Lift, Generator, CCTV
    table.string("asset_type", 50).notNullable();
    table.string("status", 30).defaultTo("operational"); // operational/under_maintenance/retired
    table.date("next_service_date").nullable();
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("assets");
};
