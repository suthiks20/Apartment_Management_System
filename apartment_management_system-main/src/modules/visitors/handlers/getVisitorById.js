const getVisitorByIdService = require("../services/getVisitorById");

function getVisitorByIdHandler(fastify) {
  const doGet = getVisitorByIdService(fastify);
  return async (request, reply) => {
    const { params, query, logTrace } = request;
    const response = await doGet({ params, query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getVisitorByIdHandler;
