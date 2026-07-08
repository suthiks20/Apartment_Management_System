const amenitiesRepo = require("../repository/amenities");

// TODO: Add validation / business logic before DB insert.

function createAmenitiesService(fastify) {
  const { createOne } = amenitiesRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: "create amenities service", logTrace });
    const knex = await fastify.knex;
    return createOne.call(knex, { input: body, logTrace });
  };
}

module.exports = createAmenitiesService;
