const deleteAmenitiesService = require("../services/delete");

function deleteAmenitiesHandler(fastify) {
  const deleteAmenities = deleteAmenitiesService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await deleteAmenities({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteAmenitiesHandler;
