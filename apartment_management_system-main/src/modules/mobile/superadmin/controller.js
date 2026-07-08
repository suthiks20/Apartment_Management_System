const CustomError = require('../../../app/errorHandler/CustomError');
const mobileSuperAdminService = require('./service');
const { mobileSuccessResponse } = require('../common/response');

function mobileSuperAdminDashboardHandler(fastify) {
  const getDashboard = mobileSuperAdminService(fastify);

  return async (request, reply) => {
    try {
      const data = await getDashboard({ user: request.user, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Dashboard fetched successfully'));
    } catch (error) {
      if (error instanceof CustomError) {
        return reply.code(error.code).send(error.response);
      }
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile super admin dashboard handler');
      return reply.code(500).send({ error: true, message: error.message || 'Failed to fetch super admin dashboard', code: 500 });
    }
  };
}

module.exports = mobileSuperAdminDashboardHandler;
