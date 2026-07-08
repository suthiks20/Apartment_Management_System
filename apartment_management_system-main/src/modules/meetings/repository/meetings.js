const { logQuery } = require("../../../app/commons/helpers");
const { MEETING } = require("../commons/constants");

// TODO: Add more query functions as required by the module's business logic.

function meetingsRepo(fastify) {
  async function createOne({ input, logTrace }) {
    const knex = this;
    const query = knex(MEETING.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Meetings", logTrace });
    const response = await query;
    return response[0];
  }

  async function findAll({ filters = {}, logTrace }) {
    const knex = this;
    const query = knex(MEETING.NAME)
      .select("id", "society_id", "title", "meeting_type", "scheduled_at", "status", "created_at", "updated_at")
      .orderBy("created_at", "desc")
      .limit(500);
    if (filters.society_id) query.where({ society_id: filters.society_id });
    logQuery({ logger: fastify.log, query, context: "Find All Meetings", logTrace });
    return query;
  }

  async function findById({ id, logTrace }) {
    const knex = this;
    const query = knex(MEETING.NAME)
      .select("id", "society_id", "title", "meeting_type", "scheduled_at", "status", "created_at", "updated_at")
      .where({ id })
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Meetings By Id", logTrace });
    return query;
  }

  async function updateById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(MEETING.NAME).returning("*").where({ id }).update(input);
    logQuery({ logger: fastify.log, query, context: "Update Meetings", logTrace });
    const response = await query;
    return response[0];
  }

  async function deleteById({ id, logTrace }) {
    const knex = this;
    const query = knex(MEETING.NAME).where({ id }).del().returning("*");
    logQuery({ logger: fastify.log, query, context: "Delete Meetings", logTrace });
    const response = await query;
    return response[0];
  }

  return { createOne, findAll, findById, updateById, deleteById };
}

module.exports = meetingsRepo;
