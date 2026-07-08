const updateNoticesService = require("../services/update");

function updateNoticesHandler(fastify) {
  const updateNotices = updateNoticesService(fastify);
  return async (request, reply) => {
    const { params: { id }, body, logTrace } = request;
    const response = await updateNotices({ id, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateNoticesHandler;
