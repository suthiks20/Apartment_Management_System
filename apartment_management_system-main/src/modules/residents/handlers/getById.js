const getResidentsByIdService = require('../services/getById');

function getResidentsByIdHandler(fastify) {
  const getResidentsById = getResidentsByIdService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const response = await getResidentsById({ params, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getResidentsByIdHandler;
