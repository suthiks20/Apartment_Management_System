const updateStaffService = require("../services/update");

function updateStaffHandler(fastify) {
  const updateStaff = updateStaffService(fastify);
  return async (request, reply) => {
    const { params: { id }, body, logTrace } = request;
    const response = await updateStaff({ id, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateStaffHandler;
