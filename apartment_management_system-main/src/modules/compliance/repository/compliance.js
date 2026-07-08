const { logQuery } = require("../../../app/commons/helpers");
const { COMPLIANCE } = require("../commons/constants");

// TODO: Add more query functions as required by the module's business logic.

function complianceRepo(fastify) {
  async function createOne({ input, logTrace }) {
    const knex = this;
    const query = knex(COMPLIANCE.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Compliance", logTrace });
    const response = await query;
    return response[0];
  }

  async function findAll({ filters = {}, logTrace }) {
    const knex = this;
    const query = knex(COMPLIANCE.NAME).select("*").orderBy("created_at", "desc");
    if (filters.society_id) query.where({ society_id: filters.society_id });
    logQuery({ logger: fastify.log, query, context: "Find All Compliance", logTrace });
    return query;
  }

  async function findById({ id, logTrace }) {
    const knex = this;
    const query = knex(COMPLIANCE.NAME).select("*").where({ id }).first();
    logQuery({ logger: fastify.log, query, context: "Find Compliance By Id", logTrace });
    return query;
  }

  async function updateById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(COMPLIANCE.NAME).returning("*").where({ id }).update(input);
    logQuery({ logger: fastify.log, query, context: "Update Compliance", logTrace });
    const response = await query;
    return response[0];
  }

  async function deleteById({ id, logTrace }) {
    const knex = this;
    const query = knex(COMPLIANCE.NAME).where({ id }).del().returning("*");
    logQuery({ logger: fastify.log, query, context: "Delete Compliance", logTrace });
    const response = await query;
    return response[0];
  }

  return { createOne, findAll, findById, updateById, deleteById };
}

module.exports = complianceRepo;
