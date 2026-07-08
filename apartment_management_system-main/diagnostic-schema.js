const knex = require('knex');
const config = require('./config/knexConfig');

(async () => {
  const db = knex(config);
  try {
    console.log('\n=== COMPLAINTS TABLE COLUMNS ===');
    const complaintsCols = await db.raw(`
      SELECT column_name, data_type, column_default, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'complaints'
      ORDER BY ordinal_position;
    `);
    console.table(complaintsCols.rows);

    console.log('\n=== UNITS TABLE COLUMNS (first 10) ===');
    const unitsCols = await db.raw(`
      SELECT column_name, data_type, column_default, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'units'
      ORDER BY ordinal_position
      LIMIT 10;
    `);
    console.table(unitsCols.rows);

    console.log('\n=== RESIDENTS TABLE COLUMNS (first 10) ===');
    const residentsCols = await db.raw(`
      SELECT column_name, data_type, column_default, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'residents'
      ORDER BY ordinal_position
      LIMIT 10;
    `);
    console.table(residentsCols.rows);

    console.log('\n=== STAFF TABLE COLUMNS (first 10) ===');
    const staffCols = await db.raw(`
      SELECT column_name, data_type, column_default, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'staff'
      ORDER BY ordinal_position
      LIMIT 10;
    `);
    console.table(staffCols.rows);

    console.log('\n=== SAMPLE COMPLAINT DATA (5 rows) ===');
    const samples = await db.raw(`
      SELECT id, status, priority, is_active, society_id, unit_id, raised_by, assigned_to
      FROM complaints
      LIMIT 5;
    `);
    console.table(samples.rows);

    console.log('\n=== COMPLAINT STATUS VALUES (sample) ===');
    const statusVals = await db.raw(`
      SELECT DISTINCT status, COUNT(*) as count
      FROM complaints
      GROUP BY status
      ORDER BY count DESC;
    `);
    console.table(statusVals.rows);

    console.log('\n=== COMPLAINT PRIORITY VALUES (sample) ===');
    const priorityVals = await db.raw(`
      SELECT DISTINCT priority, COUNT(*) as count
      FROM complaints
      GROUP BY priority
      ORDER BY count DESC;
    `);
    console.table(priorityVals.rows);

    console.log('\n=== SLA-RELATED TABLES ===');
    const slaTables = await db.raw(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name LIKE '%sla%';
    `);
    console.table(slaTables.rows);

    console.log('\n=== BLOCKS TABLE COLUMNS (first 5) ===');
    const blocksCols = await db.raw(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'blocks'
      ORDER BY ordinal_position
      LIMIT 5;
    `);
    console.table(blocksCols.rows);

    console.log('\n=== COMPLAINT_CATEGORIES TABLE COLUMNS ===');
    const catCols = await db.raw(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'complaint_categories'
      ORDER BY ordinal_position;
    `);
    console.table(catCols.rows);

    process.exit(0);
  } catch (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  }
})();
