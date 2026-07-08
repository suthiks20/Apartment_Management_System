require('dotenv').config();
const knex = require('knex');
const config = require('./config/knexConfig');
const db = knex(config);

(async () => {
  try {
    const tables = await db.raw("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;");
    console.log('Tables in database:');
    tables.rows.forEach(t => console.log('  -', t.table_name));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await db.destroy();
  }
})();
