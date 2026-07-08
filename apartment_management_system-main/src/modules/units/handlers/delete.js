const deleteUnitsService = require('../services/delete');

function deleteUnitsHandler(fastify) {
  const deleteUnits = deleteUnitsService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const response = await deleteUnits({ params, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteUnitsHandler;
