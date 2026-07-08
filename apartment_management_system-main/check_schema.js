const knex = require("knex");
const path = require("path");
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

async function checkSchema() {
  const db = knex(knexConfig);

  try {
    console.log("\n=== CHECKING SCHEMA ===\n");

    // Check residents table columns
    const residentsRes = await db.raw(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'residents' 
      ORDER BY ordinal_position
    `);
    console.log("residents columns:", residentsRes.rows.map(x => x.column_name));

    // Check sos_alerts table columns
    const sosRes = await db.raw(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'sos_alerts' 
      ORDER BY ordinal_position
    `);
    console.log("sos_alerts columns:", sosRes.rows.map(x => x.column_name));

    // Try to get one record with joins
    const result = await db("sos_alerts")
      .leftJoin("residents", "sos_alerts.resident_id", "residents.id")
      .select("sos_alerts.id", "residents.full_name")
      .limit(1)
      .catch(e => null);
    
    if (result) {
      console.log("\nJoin succeeded:", result);
    }

  } catch (error) {
    console.error("ERROR:", error.message);
  } finally {
    await db.destroy();
  }
}

checkSchema();
