const getStaffAttendanceSummaryService = require("../services/getAttendanceSummary");

function getStaffAttendanceSummaryHandler(fastify) {
  const getStaffAttendanceSummary = getStaffAttendanceSummaryService(fastify);

  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user.society_id,
    };
    const response = await getStaffAttendanceSummary({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getStaffAttendanceSummaryHandler;
