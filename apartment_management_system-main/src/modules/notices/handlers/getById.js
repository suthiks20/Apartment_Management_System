const getNoticesByIdService = require("../services/getById");

function getNoticesByIdHandler(fastify) {
  const getNoticesById = getNoticesByIdService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await getNoticesById({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getNoticesByIdHandler;
