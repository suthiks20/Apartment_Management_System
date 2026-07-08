const assetsRepo = require("../repository/assets");

function getAllAssetsService(fastify) {
  const { findAll } = assetsRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get all assets service", logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { filters, logTrace });
  };
}

module.exports = getAllAssetsService;
