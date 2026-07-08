const getAllPetsService = require('../services/getAllPets');

function getAllPetsHandler(fastify) {
  const getAllPets = getAllPetsService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const user = request.user;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? user.society_id,
    };
    if (user?.resident_id) {
      // Self-service account: force-scope to the caller's own unit only.
      filters.unit_id = user.unit_id;
    }
    const response = await getAllPets({ filters, logTrace });
    return reply.code(200).send({ success: true, data: response });
  };
}

module.exports = getAllPetsHandler;
