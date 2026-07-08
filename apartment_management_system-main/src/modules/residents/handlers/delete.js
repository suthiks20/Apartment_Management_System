const deleteResidentsService = require('../services/delete');

function deleteResidentsHandler(fastify) {
  const deleteResidents = deleteResidentsService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const response = await deleteResidents({ params, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteResidentsHandler;
