const fp = require("fastify-plugin");
const Knex = require("knex");
const setupPaginator = require("./paginator");
const { connectionCheck } = require("../../commons/helpers");

const knexPlugin = async (fastify, options) => {
  try {
    // Create knex instance
    const db = Knex({
      ...options,
    });

    // Setup pagination helpers
    setupPaginator(db);

    // Test DB connection
    await connectionCheck(db);

    // Main knex decorator
    fastify.decorate("knex", db);

    // Compatibility layer for old code using fastify.pg.pool
    fastify.decorate("pg", {
      pool: db,
    });

    // Graceful shutdown
    fastify.addHook("onClose", async () => {
      await db.destroy();
    });

    fastify.log.info("✅ Database connected successfully");

  } catch (e) {
    fastify.log.error(e, "❌ DB connection failed");
    throw new Error(`Connection Failed: ${e.message}`);
  }
};

module.exports = fp(knexPlugin);