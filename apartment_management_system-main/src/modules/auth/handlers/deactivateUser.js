const deactivateUserService = require('../services/deactivateUser');

/**
 * Handler for PUT /users/:id/deactivate
 */
function deactivateUserHandler(fastify) {
  const deactivateUser = deactivateUserService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const callerRole = request.user.role;
    const callerSocietyId = request.user.society_id;
    const callerUserId = request.user.user_id;
    const response = await deactivateUser({ params, callerRole, callerSocietyId, callerUserId, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deactivateUserHandler;
