/**
 * M1 — Resident & Unit Management
 * FRD Tables: societies, blocks, units, residents, emergency_contacts, vehicles, pets, lease_agreements
 * TODO: Implement full schema per FRD §5.1 (societies, blocks, units, residents, etc.)
 */
exports.up = function (knex) {
  return knex.schema
    .createTable("societies", table => {
      table.increments("society_id").primary();
      table.string("society_name", 150).notNullable();
      table.string("registration_no", 50).nullable();
      table.string("city", 80).notNullable();
      table.string("state", 80).notNullable();
      table.string("pincode", 6).notNullable();
      table.boolean("is_active").defaultTo(true);
      table.timestamps(true, true);
    })
    .createTable("blocks", table => {
      table.increments("block_id").primary();
      table.integer("society_id").references("society_id").inTable("societies").notNullable();
      table.string("block_name", 50).notNullable();
      table.integer("total_floors").defaultTo(1);
      table.boolean("is_active").defaultTo(true);
    })
    .createTable("units", table => {
      table.increments("unit_id").primary();
      table.integer("society_id").references("society_id").inTable("societies").notNullable();
      table.integer("block_id").references("block_id").inTable("blocks").nullable();
      table.string("unit_number", 20).notNullable();
      table.integer("floor_number").defaultTo(0);
      table.string("unit_type", 20).notNullable(); // 1BHK/2BHK/3BHK/Studio
      table.string("ownership_type", 20).defaultTo("OWNED"); // OWNED/RENTED/VACANT
      table.boolean("is_active").defaultTo(true);
      table.timestamp("created_at").defaultTo(knex.fn.now());
    })
    .createTable("residents", table => {
      table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
      table.integer("society_id").references("society_id").inTable("societies").notNullable();
      table.integer("unit_id").references("unit_id").inTable("units").notNullable();
      table.string("full_name", 150).notNullable();
      table.string("relationship", 30).defaultTo("PRIMARY"); // PRIMARY/SPOUSE/CHILD/PARENT/DEPENDENT
      table.string("resident_type", 20).defaultTo("OWNER"); // OWNER/TENANT/FAMILY
      table.string("mobile_primary", 15).notNullable();
      table.string("email", 150).nullable();
      table.date("move_in_date").notNullable();
      table.date("move_out_date").nullable();
      table.boolean("is_active").defaultTo(true);
      table.timestamps(true, true);
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists("residents")
    .dropTableIfExists("units")
    .dropTableIfExists("blocks")
    .dropTableIfExists("societies");
};
