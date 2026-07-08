exports.up = async knex => {
  const add = async (col, def) => {
    const has = await knex.schema.hasColumn('residents', col);
    if (!has) {
      await knex.schema.alterTable('residents', t => def(t));
    }
  };

  await add('member_count',    t => t.integer('member_count').nullable().defaultTo(1));
  await add('adults_count',    t => t.integer('adults_count').nullable().defaultTo(0));
  await add('children_count',  t => t.integer('children_count').nullable().defaultTo(0));
  await add('status',          t => t.string('status', 30).nullable().defaultTo('ACTIVE'));
  await add('move_in_date',    t => {}); // exists from original migration, skip

  // Backfill nulls so recomputeUnitOccupancy gets non-null sums
  await knex('residents').whereNull('member_count').update({ member_count: 1 });
  await knex('residents').whereNull('adults_count').update({ adults_count: 0 });
  await knex('residents').whereNull('children_count').update({ children_count: 0 });
};

exports.down = async knex => {
  // intentionally a no-op to avoid data loss on rollback
};
