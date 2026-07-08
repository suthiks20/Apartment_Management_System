const { logQuery } = require("../../../app/commons/helpers");
const { ASSET } = require("../commons/constants");

// TODO: Add more query functions as required by the module's business logic.

function assetsRepo(fastify) {
  async function createOne({ input, logTrace }) {
    const knex = this;
    const query = knex(ASSET.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Assets", logTrace });
    const response = await query;
    return response[0];
  }

  async function findAll({ filters = {}, logTrace }) {
    const knex = this;
    const query = knex(ASSET.NAME).select("*").orderBy("created_at", "desc");
    if (filters.society_id) query.where({ society_id: filters.society_id });
    logQuery({ logger: fastify.log, query, context: "Find All Assets", logTrace });
    return query;
  }

  async function findById({ id, logTrace }) {
    const knex = this;
    const query = knex(ASSET.NAME).select("*").where({ id }).first();
    logQuery({ logger: fastify.log, query, context: "Find Assets By Id", logTrace });
    return query;
  }

  async function updateById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(ASSET.NAME).returning("*").where({ id }).update(input);
    logQuery({ logger: fastify.log, query, context: "Update Assets", logTrace });
    const response = await query;
    return response[0];
  }

  async function deleteById({ id, logTrace }) {
    const knex = this;
    const query = knex(ASSET.NAME).where({ id }).del().returning("*");
    logQuery({ logger: fastify.log, query, context: "Delete Assets", logTrace });
    const response = await query;
    return response[0];
  }

  return { createOne, findAll, findById, updateById, deleteById };
}

module.exports = assetsRepo;
