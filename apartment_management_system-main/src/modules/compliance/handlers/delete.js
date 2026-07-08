const deleteComplianceService = require("../services/delete");

function deleteComplianceHandler(fastify) {
  const deleteCompliance = deleteComplianceService(fastify);
  return async (request, reply) => {
    const { params: { id }, logTrace } = request;
    const response = await deleteCompliance({ id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = deleteComplianceHandler;
