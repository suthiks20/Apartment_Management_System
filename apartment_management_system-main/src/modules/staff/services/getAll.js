const staffRepo = require("../repository/staff");

function getAllStaffService(fastify) {
  const { findAll } = staffRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get all staff service", logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { filters, logTrace });
  };
}

module.exports = getAllStaffService;
