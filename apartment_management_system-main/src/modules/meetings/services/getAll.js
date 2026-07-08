const meetingsRepo = require("../repository/meetings");

function getAllMeetingsService(fastify) {
  const { findAll } = meetingsRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get all meetings service", logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { filters, logTrace });
  };
}

module.exports = getAllMeetingsService;
