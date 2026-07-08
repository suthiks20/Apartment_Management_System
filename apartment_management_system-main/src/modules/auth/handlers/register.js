const registerService = require('../services/register');

/**
 * Handler for POST /auth/register
 * Delegates to registerService; requires caller to be SUPER_ADMIN.
 */
function registerHandler(fastify) {
  const register = registerService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const callerRole = request.user.role;
    const response = await register({ body, callerRole, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = registerHandler;
