require('dotenv').config();
const axios = require('axios');
const knex = require('knex');
const config = require('./config/knexConfig');

const client = knex(config);
const ADMIN_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYWFhYWFhYWEtYmJiYi1jY2NjLWRkZGQtZWVlZWVlZWVlZWVlIiwicm9sZSI6IkFETUlOIiwic29jaWV0eV9pZCI6MSwiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsImlhdCI6MTc4MTA4NjczMiwiZXhwIjoxNzgxMTczMTMyfQ.d5fI_wq6abWn_zjzzomtI7RVvs73Ad351jrJGp8zc6Y';

(async () => {
  try {
    console.log('='.repeat(80));
    console.log('PATROL DASHBOARD DEBUG');
    console.log('='.repeat(80));

    // Test 1: API Call
    console.log('\n[TEST 1] Dashboard API Call');
    const apiRes = await axios.get('http://localhost:4444/v1/patrol/dashboard?society_id=1');
    console.log('API Status:', apiRes.status);
    console.log('API Response:', JSON.stringify(apiRes.data, null, 2));

    // Test 2: Database Queries
    console.log('\n' + '='.repeat(80));
    console.log('[TEST 2] Database Queries');
    console.log('='.repeat(80));

    // QR Points Count
    console.log('\n[QR Points] Active QR Points Count (society_id=1, is_active=true)');
    const qrPoints = await client('patrol_qr_points')
      .count('id as count')
      .where({ society_id: 1, is_active: true })
      .first();
    console.log('QR Points Total:', qrPoints);

    // Active Patrols Count
    console.log('\n[Active Patrols] Count (society_id=1, patrol_status=ACTIVE)');
    const activePatrols = await client('security_patrols')
      .count('id as count')
      .where({ society_id: 1, patrol_status: 'ACTIVE' })
      .first();
    console.log('Active Patrols:', activePatrols);

    // Completed Today Count
    console.log('\n[Completed Today] Count (society_id=1, patrol_status=COMPLETED, completed_at >= today)');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString();
    const completedToday = await client('security_patrols')
      .count('id as count')
      .where({ society_id: 1, patrol_status: 'COMPLETED' })
      .where('completed_at', '>=', todayIso)
      .first();
    console.log('Completed Today:', completedToday);

    // Fraud Flags Open Count
    console.log('\n[Fraud Flags Open] Count (society_id=1, is_reviewed=false)');
    const fraudFlags = await client('patrol_fraud_flags')
      .count('id as count')
      .where({ society_id: 1, is_reviewed: false })
      .first();
    console.log('Fraud Flags Open:', fraudFlags);

    // Recent Patrols with all details
    console.log('\n[Recent Patrols] Details (last 10)');
    const recentPatrols = await client('security_patrols')
      .leftJoin('staff', 'security_patrols.guard_id', 'staff.id')
      .select(
        'security_patrols.*',
        client.raw("staff.name as guard_name"),
        client.raw("staff.role as guard_role")
      )
      .where('security_patrols.society_id', 1)
      .orderBy('security_patrols.started_at', 'desc')
      .limit(10);
    
    console.log(`Found ${recentPatrols.length} recent patrols:`);
    recentPatrols.forEach((p, i) => {
      console.log(`\n  Patrol ${i+1}:`);
      console.log(`    ID: ${p.id}`);
      console.log(`    Guard ID: ${p.guard_id}`);
      console.log(`    Guard Name: ${p.guard_name}`);
      console.log(`    Guard Role: ${p.guard_role}`);
      console.log(`    Status: ${p.patrol_status}`);
      console.log(`    Scanned/Total: ${p.scanned_points}/${p.total_points}`);
      console.log(`    Completion: ${p.completion_pct}%`);
      console.log(`    Started: ${p.started_at}`);
      console.log(`    Completed: ${p.completed_at}`);
    });

    // Check if staff records exist
    console.log('\n' + '='.repeat(80));
    console.log('[CHECK] Staff Records');
    console.log('='.repeat(80));
    const staffRecords = await client('staff').where({ society_id: 1 }).limit(5);
    console.log(`Staff records found: ${staffRecords.length}`);
    if (staffRecords.length > 0) {
      console.log('Sample staff records:');
      staffRecords.slice(0, 3).forEach((s, i) => {
        console.log(`  ${i+1}. ID: ${s.id}, Name: ${s.name}, Role: ${s.role}`);
      });
    }

    // Check patrol scan logs
    console.log('\n[CHECK] Patrol Scan Logs');
    const scanLogs = await client('patrol_scan_logs')
      .limit(5);
    console.log(`Patrol scan logs found: ${scanLogs.length}`);
    if (scanLogs.length > 0) {
      console.log('Sample scan logs:');
      scanLogs.slice(0, 3).forEach((s, i) => {
        console.log(`  ${i+1}. Patrol ID: ${s.patrol_id}, QR Point ID: ${s.qr_point_id}`);
      });
    }

    console.log('\n' + '='.repeat(80));
    console.log('DEBUG COMPLETE');
    console.log('='.repeat(80));

  } catch (err) {
    console.error('Error Details:');
    console.error('Status:', err.response?.status);
    console.error('Data:', err.response?.data);
    console.error('Message:', err.message);
  } finally {
    process.exit(0);
  }
})();
