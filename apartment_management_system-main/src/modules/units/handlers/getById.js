const getUnitsByIdService = require('../services/getById');

function getUnitsByIdHandler(fastify) {
  const getUnitsById = getUnitsByIdService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const response = await getUnitsById({ params, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getUnitsByIdHandler;
