const updateComplianceService = require("../services/update");

function updateComplianceHandler(fastify) {
  const updateCompliance = updateComplianceService(fastify);
  return async (request, reply) => {
    const { params: { id }, body, logTrace } = request;
    const response = await updateCompliance({ id, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateComplianceHandler;
