const deleteStaffService = require("../services/delete");

function deleteStaffHandler(fastify) {
  const deleteStaff = deleteStaffService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await deleteStaff({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteStaffHandler;
