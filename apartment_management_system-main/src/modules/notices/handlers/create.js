const createNoticesService = require("../services/create");

function createNoticesHandler(fastify) {
  const createNotices = createNoticesService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const body = {
      ...request.body,
      society_id: request.body.society_id ?? request.user?.society_id ?? 1,
      created_by: request.user?.user_id ?? request.user?.id ?? "00000000-0000-0000-0000-000000000001",
    };
    const response = await createNotices({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createNoticesHandler;
