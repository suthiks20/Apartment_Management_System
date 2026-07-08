const getComplianceByIdService = require("../services/getById");

function getComplianceByIdHandler(fastify) {
  const getComplianceById = getComplianceByIdService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await getComplianceById({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getComplianceByIdHandler;
