crate priority sla:
exports.up = async (knex) => {
  const exists = await knex.schema.hasTable('priority_sla_config');
  if (!exists) {
    await knex.schema.createTable('priority_sla_config', (t) => {
      t.increments('id').primary();
      t.integer('society_id').notNullable().references('society_id').inTable('societies');
      t.string('priority', 20).notNullable();
      t.integer('response_hours').notNullable().defaultTo(48);
      t.string('label', 100).nullable();
      t.boolean('is_active').defaultTo(true);
      t.timestamps(true, true);

      t.unique(['society_id', 'priority']);
    });

    await knex('priority_sla_config').insert([
      { society_id: 1, priority: 'CRITICAL', response_hours: 4,  label: 'Response within 4 hours' },
      { society_id: 1, priority: 'HIGH',     response_hours: 24, label: 'Response within 24 hours' },
      { society_id: 1, priority: 'MEDIUM',   response_hours: 48, label: 'Response within 48 hours' },
      { society_id: 1, priority: 'LOW',      response_hours: 72, label: 'Response within 72 hours' },
    ]);
  }
};

exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('priority_sla_config');
};