const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const knexConfig = require('./config/knexConfig');
const knex = require('knex')(knexConfig);

(async () => {
  try {
    const countResult = await knex.raw('SELECT COUNT(*) AS count FROM payments');
    const count = countResult.rows ? countResult.rows[0].count : countResult[0].count;
    console.log('COUNT', count);

    const sampleResult = await knex.raw('SELECT * FROM payments LIMIT 20');
    const sample = sampleResult.rows ? sampleResult.rows : sampleResult[0];
    console.log('SAMPLE', JSON.stringify(sample, null, 2));
  } catch (err) {
    console.error('ERR', err.message);
  } finally {
    await knex.destroy();
  }
})();
