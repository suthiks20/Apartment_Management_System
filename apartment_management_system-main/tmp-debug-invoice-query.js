const path = require('path');
const dotenv = require('dotenv');
const Knex = require('knex');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
const config = require('./config/knexConfig');
const knex = Knex(config);

(async () => {
  try {
    const countResult = await knex.raw('select count(*) as cnt from invoices where society_id = ? and is_active = ?', [1, true]);
    console.log('countResult', JSON.stringify(countResult.rows || countResult[0] || countResult));

    const query = knex('invoices')
      .where({ society_id: 1, is_active: true })
      .orderBy('created_at', 'desc');
    const q = query.toSQL();
    console.log('sql', q.sql);
    console.log('bindings', q.bindings);

    await knex.destroy();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
})();
