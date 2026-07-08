const createInviteService = require("../services/createInvite");

function createInviteHandler(fastify) {
  const doCreate = createInviteService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await doCreate({ body, user: request.user, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createInviteHandler;
