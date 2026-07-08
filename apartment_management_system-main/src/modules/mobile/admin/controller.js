const mobileAdminDashboardService = require('./service');
const { mobileSuccessResponse } = require('../common/response');

function mobileAdminDashboardHandler(fastify) {
  const getMobileAdminDashboard = mobileAdminDashboardService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;

      let society_id = request.query.society_id ?? request.user.society_id;
      if (!society_id) {
        const knex = await fastify.knex;
        const first = await knex('societies').select('society_id').orderBy('society_id').first();
        society_id = first?.society_id ?? 1;
      }

      const data = await getMobileAdminDashboard({
        society_id: Number(society_id),
        query: request.query,
        user: request.user,
        logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile admin dashboard handler');
      return reply.code(500).send({
        error: true,
        message: error.message || 'Failed to fetch mobile admin dashboard data',
        code: 500,
      });
    }
  };
}

module.exports = mobileAdminDashboardHandler;
