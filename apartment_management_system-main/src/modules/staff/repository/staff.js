const { logQuery } = require("../../../app/commons/helpers");
const { STAFF } = require("../commons/constants");

// TODO: Add more query functions as required by the module's business logic.

function staffRepo(fastify) {
  async function createOne({ input, logTrace }) {
    const knex = this;
    const query = knex(STAFF.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Staff", logTrace });
    const response = await query;
    return response[0];
  }

  async function findAll({ filters = {}, logTrace }) {
    const knex = this;
    const limit  = Math.min(parseInt(filters.limit, 10) || 100, 500);
    const offset = filters.offset !== undefined
      ? Math.max(parseInt(filters.offset, 10) || 0, 0)
      : (Math.max(parseInt(filters.page, 10) || 1, 1) - 1) * limit;

    const query = knex(STAFF.NAME)
      .select("id", "society_id", "name", "role", "mobile", "is_active", "created_at", "updated_at")
      .orderBy("created_at", "desc")
      .limit(limit)
      .offset(offset);
    if (filters.society_id) query.where({ society_id: filters.society_id });
    if (filters.department) query.where({ department: filters.department });
    if (filters.is_active !== undefined) query.where({ is_active: filters.is_active });
    logQuery({ logger: fastify.log, query, context: "Find All Staff", logTrace });
    return query;
  }

  async function findById({ id, logTrace }) {
    const knex = this;
    const query = knex(STAFF.NAME)
      .select("id", "society_id", "name", "role", "mobile", "is_active", "created_at", "updated_at")
      .where({ id })
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Staff By Id", logTrace });
    return query;
  }

  async function updateById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(STAFF.NAME).returning("*").where({ id }).update(input);
    logQuery({ logger: fastify.log, query, context: "Update Staff", logTrace });
    const response = await query;
    return response[0];
  }

  async function deleteById({ id, logTrace }) {
    const knex = this;
    const query = knex(STAFF.NAME).where({ id }).del().returning("*");
    logQuery({ logger: fastify.log, query, context: "Delete Staff", logTrace });
    const response = await query;
    return response[0];
  }

  async function countActive({ society_id, logTrace }) {
    const knex = this;
    const query = knex(STAFF.NAME)
      .where({ society_id, is_active: true })
      .count("id as count")
      .first();
    logQuery({ logger: fastify.log, query, context: "Count Active Staff", logTrace });
    const result = await query;
    return Number(result?.count ?? 0);
  }

  return { createOne, findAll, findById, updateById, deleteById, countActive };
}

module.exports = staffRepo;
