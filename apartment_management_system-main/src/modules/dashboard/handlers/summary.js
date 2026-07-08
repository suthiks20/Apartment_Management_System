const dashboardSummaryService = require('../services/summary');

/**
 * Handler for GET /dashboard/summary
 * Returns a simple summary of key metrics.
 */
function summaryHandler(fastify) {
  const getSummary = dashboardSummaryService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = request.user.society_id;

      if (!society_id) {
        return reply.code(400).send({
          error: true,
          message: 'society_id not found on user token',
          code: 400
        });
      }

      const data = await getSummary({ society_id, logTrace });
      return reply.code(200).send({ data });
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in summary handler');
      return reply.code(500).send({ 
        error: true, 
        message: error.message || 'Failed to fetch dashboard summary',
        code: 500 
      });
    }
  };
}

module.exports = summaryHandler;