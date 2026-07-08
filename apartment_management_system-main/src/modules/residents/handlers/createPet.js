const residentsRepo = require('../repository/residents');
const { CustomError } = require('../../../app/errorHandler');

function createPetHandler(fastify) {
  return async (request, reply) => {
    const { body, logTrace } = request;
    const knex = await fastify.knex;
    const repo = residentsRepo(fastify);

    const society_id = body.society_id ?? request.user.society_id;

    const input = { ...body, society_id };
    const pet = await repo.createPet.call(knex, { input, logTrace });
    return reply.code(201).send(pet);
  };
}

module.exports = createPetHandler;
