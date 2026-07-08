const assetsRepo = require("../repository/assets");

// TODO: Add validation / business logic before DB insert.

function createAssetsService(fastify) {
  const { createOne } = assetsRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: "create assets service", logTrace });
    const knex = await fastify.knex;
    return createOne.call(knex, { input: body, logTrace });
  };
}

module.exports = createAssetsService;
