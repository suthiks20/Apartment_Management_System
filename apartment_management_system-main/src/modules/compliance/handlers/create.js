const createComplianceService = require("../services/create");

function createComplianceHandler(fastify) {
  const createCompliance = createComplianceService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createCompliance({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createComplianceHandler;
