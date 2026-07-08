const residentsRepo = require('../repository/residents');

function getAllVehiclesService(fastify) {
  const { findAllVehicles } = residentsRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: 'get all vehicles service', logTrace });
    const knex = await fastify.knex;
    return findAllVehicles.call(knex, { filters, logTrace });
  };
}

module.exports = getAllVehiclesService;
