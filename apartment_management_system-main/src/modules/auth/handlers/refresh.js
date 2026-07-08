const refreshService = require('../services/refresh');

/**
 * Handler for POST /auth/refresh
 * Public route — validates the refresh token internally.
 */
function refreshHandler(fastify) {
  const refresh = refreshService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await refresh({ body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = refreshHandler;
