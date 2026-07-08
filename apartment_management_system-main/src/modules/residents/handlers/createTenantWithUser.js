const createTenantWithUserService = require('../services/createTenantWithUser');

function createTenantWithUserHandler(fastify) {
  const service = createTenantWithUserService(fastify);
  return async (request, reply) => {
    const body = {
      ...request.body,
      society_id: request.body.society_id
        ? Number(request.body.society_id)
        : (request.user.society_id ? Number(request.user.society_id) : undefined),
    };
    const result = await service({ body, callerId: request.user.user_id, logTrace: request.logTrace });
    return reply.code(201).send({ success: true, data: result });
  };
}

module.exports = createTenantWithUserHandler;
