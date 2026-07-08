const getResidentSummaryService = require('../services/summary');

function getResidentSummaryHandler(fastify) {
  const getSummary = getResidentSummaryService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await getSummary({ user: request.user, query, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getResidentSummaryHandler;
