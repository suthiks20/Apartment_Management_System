const getStaffAttendanceService = require("../services/getAttendance");

function getStaffAttendanceHandler(fastify) {
  const getStaffAttendance = getStaffAttendanceService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user.society_id,
    };
    const response = await getStaffAttendance({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getStaffAttendanceHandler;
