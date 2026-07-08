const logoutService = require('../services/logout');

/**
 * Handler for POST /auth/logout
 * Requires a valid Bearer token; revokes the supplied refresh token.
 */
function logoutHandler(fastify) {
  const logout = logoutService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const userId = request.user && request.user.user_id;
    const societyId = request.user && request.user.society_id;
    const response = await logout({ body, userId, societyId, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = logoutHandler;
