/**
 * M2 — Financial Management
 * FRD Tables: maintenance_invoices, payments, expenses, penalty_configs
 * TODO: Implement full schema per FRD §M2
 */
exports.up = function (knex) {
  return knex.schema.createTable("financials", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.uuid("unit_id").notNullable();
    table.string("type", 30).notNullable(); // INVOICE/PAYMENT/EXPENSE
    table.decimal("amount", 12, 2).notNullable();
    table.string("status", 20).defaultTo("pending"); // pending/paid/overdue
    table.date("due_date").nullable();
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("financials");
};
