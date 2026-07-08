const getUnitsSummaryService = require('../services/summary');

function getUnitsSummaryHandler(fastify) {
  const getSummary = getUnitsSummaryService(fastify);
  return async (request, reply) => {
    try {
      const { query, user, logTrace } = request;
      const response = await getSummary({ user, query, logTrace });
      return reply.code(200).send(response);
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in getUnitsSummary handler');
      return reply.code(500).send({ 
        error: true, 
        message: error.message || 'Failed to fetch units summary',
        code: 500 
      });
    }
  };
}

module.exports = getUnitsSummaryHandler;
