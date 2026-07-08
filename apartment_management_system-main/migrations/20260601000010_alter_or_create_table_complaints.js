exports.up = async knex => {
  const exists = await knex.schema.hasTable('complaints');
  if (!exists) {
    return knex.schema.createTable('complaints', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable();
      table.integer('unit_id').notNullable();
      table.uuid('raised_by').notNullable();
      table.uuid('cat_id').notNullable();
      table.string('ticket_number', 20).notNullable().unique();
      table.string('title', 200).notNullable();
      table.text('description').notNullable();
      table.string('priority', 15).notNullable().defaultTo('MEDIUM');
      table.string('status', 20).notNullable().defaultTo('OPEN');
      table.uuid('assigned_to').nullable();
      table.timestamp('assigned_at').nullable();
      table.timestamp('resolved_at').nullable();
      table.text('resolution_notes').nullable();
      table.smallint('resident_rating').nullable();
      table.string('resident_feedback', 500).nullable();
      table.boolean('sla_breach').notNullable().defaultTo(false);
      table.integer('escalation_count').notNullable().defaultTo(0);
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('society_id');
      table.index('unit_id');
      table.index('raised_by');
      table.index('status');
      table.index('priority');
      table.index('cat_id');
      table.index('sla_breach');
      table.index('created_at');
    });
  }

  // ALTER existing table — add columns that are missing from the original minimal schema
  const addIfMissing = async (column, addFn) => {
    const has = await knex.schema.hasColumn('complaints', column);
    if (!has) await knex.schema.alterTable('complaints', addFn);
  };

  await addIfMissing('society_id',        t => t.integer('society_id').notNullable().defaultTo(1));
  await addIfMissing('unit_id',           t => t.integer('unit_id').notNullable().defaultTo(0));
  await addIfMissing('raised_by',         t => t.uuid('raised_by').nullable());
  await addIfMissing('cat_id',            t => t.uuid('cat_id').nullable());
  await addIfMissing('ticket_number',     t => t.string('ticket_number', 20).nullable());
  await addIfMissing('assigned_to',       t => t.uuid('assigned_to').nullable());
  await addIfMissing('assigned_at',       t => t.timestamp('assigned_at').nullable());
  await addIfMissing('resolved_at',       t => t.timestamp('resolved_at').nullable());
  await addIfMissing('resolution_notes',  t => t.text('resolution_notes').nullable());
  await addIfMissing('resident_rating',   t => t.smallint('resident_rating').nullable());
  await addIfMissing('resident_feedback', t => t.string('resident_feedback', 500).nullable());
  await addIfMissing('sla_breach',        t => t.boolean('sla_breach').notNullable().defaultTo(false));
  await addIfMissing('sla_hours',         t => t.integer('sla_hours').nullable().defaultTo(null));
  await addIfMissing('escalation_count',  t => t.integer('escalation_count').notNullable().defaultTo(0));
  await addIfMissing('is_active',         t => t.boolean('is_active').notNullable().defaultTo(true));
  await addIfMissing('deleted_at',        t => t.timestamp('deleted_at').nullable());
  await addIfMissing('created_by',        t => t.uuid('created_by').nullable());
  await addIfMissing('updated_by',        t => t.uuid('updated_by').nullable());
};

exports.down = knex => knex.schema.dropTableIfExists('complaints');
