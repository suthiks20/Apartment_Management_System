const noticesRepo = require("../repository/notices");

// TODO: Add validation / business logic before DB insert.

function createNoticesService(fastify) {
  const { createOne } = noticesRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: "create notices service", logTrace });
    const knex = await fastify.knex;
    return createOne.call(knex, { input: body, logTrace });
  };
}

module.exports = createNoticesService;
