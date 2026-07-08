const getAllAmenitiesService = require("../services/getAll");

function getAllAmenitiesHandler(fastify) {
  const getAllAmenities = getAllAmenitiesService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user?.society_id ?? 1,
    };
    const response = await getAllAmenities({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllAmenitiesHandler;
