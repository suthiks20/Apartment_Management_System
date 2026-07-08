const getStaffByIdService = require("../services/getById");

function getStaffByIdHandler(fastify) {
  const getStaffById = getStaffByIdService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await getStaffById({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getStaffByIdHandler;
