const complianceRepo = require("../repository/compliance");

function getAllComplianceService(fastify) {
  const { findAll } = complianceRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get all compliance service", logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { filters, logTrace });
  };
}

module.exports = getAllComplianceService;
