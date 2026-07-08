const getUserByIdService = require('../services/getUserById');

/**
 * Handler for GET /users/:id
 */
function getUserByIdHandler(fastify) {
  const getUserById = getUserByIdService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const callerRole = request.user.role;
    const callerSocietyId = request.user.society_id;
    const response = await getUserById({ params, callerRole, callerSocietyId, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getUserByIdHandler;
