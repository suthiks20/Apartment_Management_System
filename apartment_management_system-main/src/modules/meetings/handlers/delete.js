const deleteMeetingsService = require("../services/delete");

function deleteMeetingsHandler(fastify) {
  const deleteMeetings = deleteMeetingsService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await deleteMeetings({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteMeetingsHandler;
