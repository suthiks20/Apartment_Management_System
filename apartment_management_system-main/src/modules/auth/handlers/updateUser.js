const updateUserService = require('../services/updateUser');

/**
 * Handler for PUT /users/:id
 */
function updateUserHandler(fastify) {
  const updateUser = updateUserService(fastify);
  return async (request, reply) => {
    const { body, params, logTrace } = request;
    const callerRole = request.user.role;
    const callerSocietyId = request.user.society_id;
    const callerUserId = request.user.user_id;
    const response = await updateUser({ body, params, callerRole, callerSocietyId, callerUserId, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateUserHandler;
