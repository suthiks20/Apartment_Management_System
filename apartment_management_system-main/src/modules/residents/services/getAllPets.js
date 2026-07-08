const residentsRepo = require('../repository/residents');

function getAllPetsService(fastify) {
  const { findAllPets } = residentsRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: 'get all pets service', logTrace });
    const knex = await fastify.knex;
    return findAllPets.call(knex, { filters, logTrace });
  };
}

module.exports = getAllPetsService;
