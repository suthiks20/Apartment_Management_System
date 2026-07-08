const knex = require("knex");
const path = require("path");
const crypto = require("crypto");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const useSSL = process.env.DB_SSL === "true";

const knexConfig = {
  client: "pg",
  connection: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: useSSL ? { rejectUnauthorized: false } : false,
  },
  pool: { min: 2, max: 10 }
};

async function checkSosAlerts() {
  const db = knex(knexConfig);

  try {
    console.log("\n=== CHECKING SOS_ALERTS TABLE ===\n");

    // Check table exists
    const exists = await db.schema.hasTable("sos_alerts");
    console.log("✓ sos_alerts table exists:", exists);

    // Get row count
    const [countResult] = await db("sos_alerts").count("* as count");
    const count = parseInt(countResult.count);
    console.log("✓ Total sos_alerts records:", count);

    // Get column info
    const columns = await db.raw(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'sos_alerts'
      ORDER BY ordinal_position
    `);
    console.log("\n✓ sos_alerts columns:");
    columns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // Sample records (first 5)
    if (count > 0) {
      const records = await db("sos_alerts")
        .select("*")
        .limit(5)
        .orderBy("created_at", "desc");
      
      console.log(`\n✓ First ${Math.min(5, count)} records from sos_alerts:`);
      records.forEach((record, idx) => {
        console.log(`\n  Record ${idx + 1}:`);
        console.log(`    id: ${record.id}`);
        console.log(`    society_id: ${record.society_id}`);
        console.log(`    unit_id: ${record.unit_id}`);
        console.log(`    resident_id: ${record.resident_id}`);
        console.log(`    alert_type: ${record.alert_type}`);
        console.log(`    status: ${record.status}`);
        console.log(`    is_active: ${record.is_active}`);
        console.log(`    created_at: ${record.created_at}`);
      });
    } else {
      console.log("\n⚠️  No records found in sos_alerts table");
    }

    // Test the repository query
    console.log("\n\n=== TESTING REPOSITORY QUERY ===\n");
    const society_id = 1;
    const query = db("sos_alerts")
      .select("*")
      .where("society_id", society_id)
      .whereNull("deleted_at")
      .andWhere("is_active", true)
      .orderBy("created_at", "desc");

    console.log("Query for society_id=1:");
    console.log(query.toString());
    
    const results = await query;
    console.log(`Results: ${results.length} records`);
    
    if (results.length > 0) {
      console.log("First record:");
      console.log(JSON.stringify(results[0], null, 2));
    }

  } catch (error) {
    console.error("✗ ERROR:", error.message);
    console.error("\nFull error:");
    console.error(error);
  } finally {
    await db.destroy();
    console.log("\n=== DIAGNOSTIC COMPLETE ===\n");
  }
}

checkSosAlerts();
