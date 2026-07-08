const complianceRepo = require("../repository/compliance");

// TODO: Add validation / business logic before DB insert.

function createComplianceService(fastify) {
  const { createOne } = complianceRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: "create compliance service", logTrace });
    const knex = await fastify.knex;
    return createOne.call(knex, { input: body, logTrace });
  };
}

module.exports = createComplianceService;
