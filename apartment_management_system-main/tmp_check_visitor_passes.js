const knexConfig = require('./config/knexConfig');
const knex = require('knex')(knexConfig);

(async () => {
  try {
    const passCount = await knex('visitor_passes').count('* as count');
    console.log('visitor_passes count:', passCount);
    const sample = await knex('visitor_passes').select('id','visitor_name','resident_id','unit_id','society_id','is_active').limit(5);
    console.log('sample:', JSON.stringify(sample, null, 2));
  } catch (e) {
    console.error('ERROR', e);
  } finally {
    await knex.destroy();
  }
})();
