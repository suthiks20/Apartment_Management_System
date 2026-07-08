const updateMeetingsService = require("../services/update");

function updateMeetingsHandler(fastify) {
  const updateMeetings = updateMeetingsService(fastify);
  return async (request, reply) => {
    const { params: { id }, body, logTrace } = request;
    const response = await updateMeetings({ id, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateMeetingsHandler;
