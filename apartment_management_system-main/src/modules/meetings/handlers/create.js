const createMeetingsService = require("../services/create");

function createMeetingsHandler(fastify) {
  const createMeetings = createMeetingsService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createMeetings({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createMeetingsHandler;
