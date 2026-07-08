const getAllInvitesService = require("../services/getAllInvites");

function getAllInvitesHandler(fastify) {
  const doGetAll = getAllInvitesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await doGetAll({ query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllInvitesHandler;
