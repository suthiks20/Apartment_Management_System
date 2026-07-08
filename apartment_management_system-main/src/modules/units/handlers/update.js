const updateUnitsService = require('../services/update');

function updateUnitsHandler(fastify) {
  const updateUnits = updateUnitsService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await updateUnits({ params, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateUnitsHandler;
