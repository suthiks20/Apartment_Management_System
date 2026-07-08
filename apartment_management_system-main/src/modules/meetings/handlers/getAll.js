const getAllMeetingsService = require("../services/getAll");

function getAllMeetingsHandler(fastify) {
  const getAllMeetings = getAllMeetingsService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user?.society_id ?? 1,
    };
    const response = await getAllMeetings({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllMeetingsHandler;
