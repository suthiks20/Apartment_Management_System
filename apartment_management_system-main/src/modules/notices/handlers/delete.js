const deleteNoticesService = require("../services/delete");

function deleteNoticesHandler(fastify) {
  const deleteNotices = deleteNoticesService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await deleteNotices({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteNoticesHandler;
