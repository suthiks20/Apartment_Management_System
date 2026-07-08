const staffAttendanceRepo = require("../repository/staffAttendance");

function getStaffAttendanceService(fastify) {
  const { findAll } = staffAttendanceRepo(fastify);

  return async ({ filters = {}, logTrace }) => {
    fastify.log.info({ message: "get staff attendance service", logTrace });
    const knex = await fastify.knex;
    return findAll.call(knex, { filters, logTrace });
  };
}

module.exports = getStaffAttendanceService;
