require('dotenv').config();
const knex = require('knex');
const config = require('./config/knexConfig');
const db = knex(config);

(async () => {
  try {
    const columns = await db.raw(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'complaints'
      ORDER BY ordinal_position;
    `);
    console.log('Columns in complaints table:');
    columns.rows.forEach(c => console.log(`  - ${c.column_name} (${c.data_type}, nullable: ${c.is_nullable})`));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await db.destroy();
  }
})();
