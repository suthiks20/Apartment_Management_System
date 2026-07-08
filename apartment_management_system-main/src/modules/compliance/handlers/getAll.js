const getAllComplianceService = require("../services/getAll");

function getAllComplianceHandler(fastify) {
  const getAllCompliance = getAllComplianceService(fastify);
  return async (request, reply) => {
    const { logTrace } = request;
    const filters = {
      ...request.query,
      society_id: request.query.society_id ?? request.user?.society_id ?? 1,
    };
    const response = await getAllCompliance({ filters, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAllComplianceHandler;
