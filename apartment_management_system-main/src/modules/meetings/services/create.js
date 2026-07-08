const meetingsRepo = require("../repository/meetings");

// TODO: Add validation / business logic before DB insert.

function createMeetingsService(fastify) {
  const { createOne } = meetingsRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: "create meetings service", logTrace });
    const knex = await fastify.knex;
    return createOne.call(knex, { input: body, logTrace });
  };
}

module.exports = createMeetingsService;
