const revokeInviteService = require("../services/revokeInvite");

function revokeInviteHandler(fastify) {
  const doRevoke = revokeInviteService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await doRevoke({ params, body, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = revokeInviteHandler;
