const mobileFinanceDashboardService = require('./service');
const { mobileSuccessResponse } = require('../common/response');

function mobileFinanceDashboardHandler(fastify) {
  const getMobileFinanceDashboard = mobileFinanceDashboardService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;

      const data = await getMobileFinanceDashboard({
        query: request.query,
        user: request.user,
        logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile finance dashboard handler');
      return reply.code(500).send({
        error: true,
        message: error.message || 'Failed to fetch mobile finance dashboard',
        code: 500,
      });
    }
  };
}

module.exports = mobileFinanceDashboardHandler;
