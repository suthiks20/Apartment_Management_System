const createStaffAttendanceService = require("../services/createAttendance");

function createStaffAttendanceHandler(fastify) {
  const createStaffAttendance = createStaffAttendanceService(fastify);

  return async (request, reply) => {
    const { body, logTrace, user } = request;
    const input = {
      ...body,
      society_id: Number(body.society_id ?? user?.society_id),
    };
    const response = await createStaffAttendance({ input, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createStaffAttendanceHandler;
