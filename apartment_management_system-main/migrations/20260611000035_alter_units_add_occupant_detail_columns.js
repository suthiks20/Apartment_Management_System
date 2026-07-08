exports.up = async knex => {
  const add = async (col, def) => {
    const has = await knex.schema.hasColumn('units', col);
    if (!has) await knex.schema.alterTable('units', t => def(t));
  };

  // Core occupancy columns (may be missing on older deployments)
  await add('occupancy_status', t => t.string('occupancy_status', 30).nullable().defaultTo('VACANT'));
  await add('occupant_count',   t => t.integer('occupant_count').nullable().defaultTo(0));
  await add('adults_count',     t => t.integer('adults_count').nullable().defaultTo(0));
  await add('children_count',   t => t.integer('children_count').nullable().defaultTo(0));
  await add('updated_at',       t => t.timestamp('updated_at').nullable().defaultTo(knex.fn.now()));
  await add('deleted_at',       t => t.timestamp('deleted_at').nullable());

  // Backfill occupancy_status for existing rows that are NULL
  await knex('units').whereNull('occupancy_status').update({ occupancy_status: 'VACANT' });
};

exports.down = () => {};
