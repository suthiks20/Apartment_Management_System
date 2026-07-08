const getMeetingsByIdService = require("../services/getById");

function getMeetingsByIdHandler(fastify) {
  const getMeetingsById = getMeetingsByIdService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await getMeetingsById({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getMeetingsByIdHandler;
