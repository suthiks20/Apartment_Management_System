const { logQuery } = require("../../../app/commons/helpers");
const { NOTICE } = require("../commons/constants");

// TODO: Add more query functions as required by the module's business logic.

function noticesRepo(fastify) {
  async function createOne({ input, logTrace }) {
    const knex = this;
    const query = knex(NOTICE.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Notices", logTrace });
    const response = await query;
    return response[0];
  }

  async function findAll({ filters = {}, logTrace }) {
    const knex = this;
    const limit  = Math.min(parseInt(filters.limit, 10) || 50, 200);
    const offset = filters.offset !== undefined
      ? Math.max(parseInt(filters.offset, 10) || 0, 0)
      : (Math.max(parseInt(filters.page, 10) || 1, 1) - 1) * limit;

    const query = knex(NOTICE.NAME)
      .select("id", "title", "description", "created_by", "notice_type", "society_id", "created_at", "updated_at")
      .orderBy("created_at", "desc")
      .limit(limit)
      .offset(offset);

    if (filters.society_id) query.where("society_id", filters.society_id);
    if (filters.notice_type) query.where("notice_type", filters.notice_type);

    logQuery({ logger: fastify.log, query, context: "Find All Notices", logTrace });
    return query;
  }

  async function findById({ id, logTrace }) {
    const knex = this;
    const query = knex(NOTICE.NAME)
      .select("id", "title", "description", "created_by", "notice_type", "society_id", "created_at", "updated_at")
      .where({ id })
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Notices By Id", logTrace });
    return query;
  }

  async function updateById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(NOTICE.NAME).returning("*").where({ id }).update(input);
    logQuery({ logger: fastify.log, query, context: "Update Notices", logTrace });
    const response = await query;
    return response[0];
  }

  async function deleteById({ id, logTrace }) {
    const knex = this;
    const query = knex(NOTICE.NAME).where({ id }).del().returning("*");
    logQuery({ logger: fastify.log, query, context: "Delete Notices", logTrace });
    const response = await query;
    return response[0];
  }

  return { createOne, findAll, findById, updateById, deleteById };
}

module.exports = noticesRepo;
