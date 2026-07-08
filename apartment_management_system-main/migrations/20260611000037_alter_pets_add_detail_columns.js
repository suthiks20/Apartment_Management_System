/**
 * Adds extended detail columns to the pets table.
 * All columns are nullable to avoid breaking existing rows.
 */
exports.up = async knex => {
  const add = async (col, fn) => {
    const exists = await knex.schema.hasColumn('pets', col);
    if (!exists) await knex.schema.alterTable('pets', t => fn(t));
  };

  await add('nickname',         t => t.string('nickname', 80).nullable());
  await add('color',            t => t.string('color', 40).nullable());
  await add('gender',           t => t.string('gender', 10).nullable());
  await add('age_years',        t => t.decimal('age_years', 4, 1).nullable());
  await add('weight_kg',        t => t.decimal('weight_kg', 5, 2).nullable());
  await add('is_vaccinated',    t => t.boolean('is_vaccinated').defaultTo(false));
  await add('medical_notes',    t => t.text('medical_notes').nullable());
  await add('is_aggressive',    t => t.boolean('is_aggressive').defaultTo(false));
  await add('notes',            t => t.text('notes').nullable());
  await add('photo_url',        t => t.string('photo_url', 500).nullable());
};

exports.down = async knex => {
  const cols = ['nickname','color','gender','age_years','weight_kg','is_vaccinated','medical_notes','is_aggressive','notes','photo_url'];
  for (const col of cols) {
    const exists = await knex.schema.hasColumn('pets', col);
    if (exists) await knex.schema.alterTable('pets', t => t.dropColumn(col));
  }
};
