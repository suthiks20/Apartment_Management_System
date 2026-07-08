/**
 * M10 — Compliance & Documents
 * FRD Tables: compliance_documents, document_versions
 * TODO: Add document_versions table from FRD §M10
 */
exports.up = function (knex) {
  return knex.schema.createTable("compliance", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.integer("society_id").notNullable();
    table.string("document_name", 255).notNullable();
    table.string("document_type", 80).notNullable(); // REGISTRATION/LICENSE/NOC/AUDIT
    table.date("expiry_date").nullable();
    table.string("storage_url", 500).nullable(); // S3 URL
    table.string("status", 30).defaultTo("valid"); // valid/expiring_soon/expired
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("compliance");
};
