const noticesRepo = require("../repository/notices");

function getAllNoticesService(fastify) {
  const { findAll } = noticesRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get all notices service", logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { filters, logTrace });
  };
}

module.exports = getAllNoticesService;
