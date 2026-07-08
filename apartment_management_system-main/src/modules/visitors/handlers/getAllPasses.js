const getAllPassesService = require("../services/getAllPasses");

function getAllPassesHandler(fastify) {
  const doGetAll = getAllPassesService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await doGetAll({ query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllPassesHandler;
