const createVisitorService = require("../services/createVisitor");

function createVisitorHandler(fastify) {
  const doCreate = createVisitorService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const user = request.user || {
      user_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
      role: 'ADMIN',
      society_id: 1
    };
    const response = await doCreate({ body, user, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createVisitorHandler;