const getAllNoticesService = require("../services/getAll");

function getAllNoticesHandler(fastify) {
  const getAllNotices = getAllNoticesService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user?.society_id ?? 1,
    };
    const response = await getAllNotices({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllNoticesHandler;
