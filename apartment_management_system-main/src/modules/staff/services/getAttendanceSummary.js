const staffAttendanceRepo = require("../repository/staffAttendance");

function getStaffAttendanceSummaryService(fastify) {
  const { findSummary } = staffAttendanceRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get staff attendance summary service", logTrace });
    const knex = await fastify.knex;
    return findSummary.call(knex, { filters, logTrace });
  };
}

module.exports = getStaffAttendanceSummaryService;
