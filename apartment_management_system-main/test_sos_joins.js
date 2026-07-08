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

async function testSosAlertsWithJoins() {
  const db = knex(knexConfig);

  try {
    console.log("\n=== TESTING SOS ALERTS QUERY WITH JOINS ===\n");

    // Build the query exactly as the repository does
    const SOS_ALERTS = {
      NAME: "sos_alerts",
      COLUMNS: {
        ID: "id",
        SOCIETY_ID: "society_id",
        UNIT_ID: "unit_id",
        RESIDENT_ID: "resident_id",
        ALERT_TYPE: "alert_type",
        STATUS: "status",
        DELETED_AT: "deleted_at",
        IS_ACTIVE: "is_active",
        CREATED_AT: "created_at",
      }
    };

    const query = db(SOS_ALERTS.NAME)
      .leftJoin("units", `${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.UNIT_ID}`, "units.unit_id")
      .leftJoin("residents", `${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.RESIDENT_ID}`, "residents.resident_id")
      .select(
        `${SOS_ALERTS.NAME}.*`,
        db.raw("units.unit_number"),
        db.raw("residents.full_name as resident_name")
      )
      .where(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.SOCIETY_ID}`, 1)
      .whereNull(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.DELETED_AT}`)
      .andWhere(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.IS_ACTIVE}`, true)
      .orderBy(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.CREATED_AT}`, "desc")
      .limit(10);

    console.log("Query:");
    console.log(query.toString());
    console.log("\n");

    const results = await query;
    console.log(`Results: ${results.length} records\n`);
    
    if (results.length > 0) {
      results.forEach((record, idx) => {
        console.log(`Record ${idx + 1}:`);
        console.log(`  id: ${record.id}`);
        console.log(`  society_id: ${record.society_id}`);
        console.log(`  unit_id: ${record.unit_id}`);
        console.log(`  unit_number: ${record.unit_number}`);
        console.log(`  resident_id: ${record.resident_id}`);
        console.log(`  resident_name: ${record.resident_name}`);
        console.log(`  alert_type: ${record.alert_type}`);
        console.log(`  status: ${record.status}`);
        console.log(`  created_at: ${record.created_at}`);
        console.log("");
      });

      console.log("✓ Query works! Fields available:");
      const firstRecord = results[0];
      console.log(`  - unit_number: ${firstRecord.unit_number ?? "NULL"}`);
      console.log(`  - resident_name: ${firstRecord.resident_name ?? "NULL"}`);
    } else {
      console.log("No records found for society_id=1");
    }

  } catch (error) {
    console.error("✗ ERROR:", error.message);
    console.error("\nFull error:");
    console.error(error);
  } finally {
    await db.destroy();
    console.log("\n=== TEST COMPLETE ===\n");
  }
}

testSosAlertsWithJoins();
