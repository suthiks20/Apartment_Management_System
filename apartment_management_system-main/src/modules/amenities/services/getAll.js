const amenitiesRepo = require("../repository/amenities");

function getAllAmenitiesService(fastify) {
  const { findAll } = amenitiesRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get all amenities service", logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { filters, logTrace });
  };
}

module.exports = getAllAmenitiesService;
