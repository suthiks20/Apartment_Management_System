const dashboardMetricsService = require('../services/metrics');

/**
 * Handler for GET /dashboard/metrics
 * Reads society_id from the authenticated user (request.user.society_id).
 */
function metricsHandler(fastify) {
  const getMetrics = dashboardMetricsService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      // SUPER_ADMIN with no society_id defaults to the first available society
      let society_id = request.user.society_id;
      if (!society_id) {
        const knex = await fastify.knex;
        const first = await knex('societies').select('society_id').orderBy('society_id').first();
        society_id = first?.society_id ?? 1;
      }

      const data = await getMetrics({ society_id, logTrace });
      return reply.code(200).send({ data });
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in metrics handler');
      return reply.code(500).send({ 
        error: true, 
        message: error.message || 'Failed to fetch dashboard metrics',
        code: 500 
      });
    }
  };
}

module.exports = metricsHandler;
