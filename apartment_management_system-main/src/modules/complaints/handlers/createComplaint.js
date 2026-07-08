const createComplaintService = require('../services/createComplaint');

function createComplaintHandler(fastify) {
  const createComplaint = createComplaintService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createComplaint({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createComplaintHandler;
