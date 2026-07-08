const addPetService = require('../services/addPet');

function addPetHandler(fastify) {
  const addPet = addPetService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await addPet({ params, body, user: request.user, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = addPetHandler;
