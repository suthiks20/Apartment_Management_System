const getAmenitiesByIdService = require("../services/getById");

function getAmenitiesByIdHandler(fastify) {
  const getAmenitiesById = getAmenitiesByIdService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await getAmenitiesById({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAmenitiesByIdHandler;
