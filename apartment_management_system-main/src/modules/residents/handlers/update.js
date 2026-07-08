const updateResidentsService = require('../services/update');

function updateResidentsHandler(fastify) {
  const updateResidents = updateResidentsService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await updateResidents({ params, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateResidentsHandler;
