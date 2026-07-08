require("dotenv").config();

const bcrypt = require("bcryptjs");
const knex = require("knex");
const knexConfig = require("../config/knexConfig");

async function main() {
  const db = knex(knexConfig);
  const email = process.env.DEMO_ADMIN_EMAIL || "admin@example.com";
  const password = process.env.DEMO_ADMIN_PASSWORD || "password123";
  const fullName = process.env.DEMO_ADMIN_NAME || "Demo Admin";
  const mobile = process.env.DEMO_ADMIN_MOBILE || "9876543210";

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const existing = await db("users").where({ email }).first();

    if (existing) {
      await db("users")
        .where({ email })
        .update({
          full_name: fullName,
          mobile,
          password_hash: passwordHash,
          role: "SUPER_ADMIN",
          is_active: true,
          updated_at: db.fn.now()
        });
      console.log(`Demo admin updated: ${email}`);
    } else {
      await db("users").insert({
        full_name: fullName,
        email,
        mobile,
        password_hash: passwordHash,
        role: "SUPER_ADMIN",
        is_active: true,
        mfa_enabled: false
      });
      console.log(`Demo admin created: ${email}`);
    }

    console.log(`Login password: ${password}`);
  } finally {
    await db.destroy();
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
