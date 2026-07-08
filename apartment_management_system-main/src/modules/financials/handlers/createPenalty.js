const createPenaltyService = require('../services/createPenalty');

function createPenaltyHandler(fastify) {
  const createPenalty = createPenaltyService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const user = request.user;
    const response = await createPenalty({ body, logTrace, user });
    return reply.code(201).send(response);
  };
}

module.exports = createPenaltyHandler;
