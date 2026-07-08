const updateAmenitiesService = require("../services/update");

function updateAmenitiesHandler(fastify) {
  const updateAmenities = updateAmenitiesService(fastify);
  return async (request, reply) => {
    const { params: { id }, body, logTrace } = request;
    const response = await updateAmenities({ id, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateAmenitiesHandler;
