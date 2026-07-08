const createAmenitiesService = require("../services/create");

function createAmenitiesHandler(fastify) {
  const createAmenities = createAmenitiesService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createAmenities({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createAmenitiesHandler;
