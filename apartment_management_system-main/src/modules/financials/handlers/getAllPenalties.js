const getAllPenaltiesService = require('../services/getAllPenalties');

function getAllPenaltiesHandler(fastify) {
  const getAllPenalties = getAllPenaltiesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const user = request.user;
    const response = await getAllPenalties({ query, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getAllPenaltiesHandler;
