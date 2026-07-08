const staffAttendanceRepo = require("../repository/staffAttendance");

function createStaffAttendanceService(fastify) {
  const { createOne } = staffAttendanceRepo(fastify);

  return async ({ input, logTrace }) => {
    fastify.log.info({ message: "create staff attendance service", logTrace });
    const knex = await fastify.knex;
    return createOne.call(knex, { input, logTrace });
  };
}

module.exports = createStaffAttendanceService;
