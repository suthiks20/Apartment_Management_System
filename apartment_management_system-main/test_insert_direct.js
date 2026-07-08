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

async function testInsert() {
  const db = knex(knexConfig);

  try {
    console.log("\n=== TESTING VISITOR PASS INSERT ===\n");

    // Test data matching frontend payload with correct types per migration
    // society_id & unit_id are integers; resident_id, created_by, updated_by are UUIDs
    const uuid = () => crypto.randomUUID();
    
    const testData = {
      id: uuid(),
      society_id: 1,
      unit_id: 1,
      resident_id: uuid(),
      visitor_name: "Test Visitor",
      visitor_mobile: "9876543210",
      valid_from: "2026-06-18",
      valid_until: "2026-12-31",
      allowed_days: JSON.stringify(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]),
      allowed_time_from: "08:00",
      allowed_time_to: "20:00",
      pass_purpose: "Regular Visit",
      qr_token: crypto.randomBytes(32).toString("hex"),
      is_active: true,
      created_by: uuid(),
      updated_by: uuid(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    console.log("Payload before insert:");
    console.log(JSON.stringify(testData, null, 2));

    // Simulate what the service does
    const allowed_days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
    console.log("\nallowed_days (before stringify):", allowed_days);
    console.log("typeof allowed_days:", typeof allowed_days);

    const stringified = JSON.stringify(allowed_days ?? []);
    console.log("\nallowed_days (after stringify):", stringified);
    console.log("typeof after stringify:", typeof stringified);

    console.log("\n--- Attempting INSERT ---\n");
    
    const result = await db("visitor_passes").insert(testData).returning("*");

    console.log("✓ INSERT SUCCESSFUL!");
    console.log("\nInserted row:");
    console.log(JSON.stringify(result, null, 2));

    // Query it back to verify
    const verified = await db("visitor_passes").where("id", testData.id).first();
    console.log("\nVerification (queried back from DB):");
    console.log(JSON.stringify(verified, null, 2));

    console.log("\n✓ allowed_days column type verification:");
    console.log("  Raw value from DB:", verified.allowed_days);
    console.log("  Type:", typeof verified.allowed_days);
    console.log("  Can parse as JSON:", Array.isArray(JSON.parse(verified.allowed_days)));

  } catch (error) {
    console.error("✗ ERROR:", error.message);
    console.error("\nFull error:");
    console.error(error);
  } finally {
    await db.destroy();
    console.log("\n=== TEST COMPLETE ===\n");
  }
}

testInsert();
