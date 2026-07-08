const getAllStaffService = require("../services/getAll");

function getAllStaffHandler(fastify) {
  const getAllStaff = getAllStaffService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user?.society_id ?? 1,
    };
    const response = await getAllStaff({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllStaffHandler;
