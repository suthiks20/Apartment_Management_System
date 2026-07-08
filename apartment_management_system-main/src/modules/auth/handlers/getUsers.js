const getUsersService = require('../services/getUsers');

/**
 * Handler for GET /users
 */
function getUsersHandler(fastify) {
  const getUsers = getUsersService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const callerRole = request.user.role;
    const callerSocietyId = request.user.society_id;
    const response = await getUsers({ query, callerRole, callerSocietyId, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getUsersHandler;
