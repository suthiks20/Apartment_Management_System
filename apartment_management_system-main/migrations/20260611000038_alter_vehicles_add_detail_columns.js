/**
 * Adds extended detail columns to the vehicles table.
 * All columns are nullable to avoid breaking existing rows.
 */
exports.up = async knex => {
  const add = async (col, fn) => {
    const exists = await knex.schema.hasColumn('vehicles', col);
    if (!exists) await knex.schema.alterTable('vehicles', t => fn(t));
  };

  await add('fuel_type',      t => t.string('fuel_type', 20).nullable());
  await add('rfid_tag',       t => t.string('rfid_tag', 50).nullable());
  await add('sticker_number', t => t.string('sticker_number', 30).nullable());
  await add('notes',          t => t.text('notes').nullable());
  await add('photo_url',      t => t.string('photo_url', 500).nullable());
};

exports.down = async knex => {
  const cols = ['fuel_type','rfid_tag','sticker_number','notes','photo_url'];
  for (const col of cols) {
    const exists = await knex.schema.hasColumn('vehicles', col);
    if (exists) await knex.schema.alterTable('vehicles', t => t.dropColumn(col));
  }
};
