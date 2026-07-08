const loginService = require('../services/login');

/**
 * Handler for POST /auth/login
 * Public route — no JWT guard applied.
 */
function loginHandler(fastify) {
  const login = loginService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const ipAddress = request.ip;
    const userAgent = request.headers['user-agent'];
    const response = await login({ body, ipAddress, userAgent, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = loginHandler;
