const assignComplaintService = require('../services/assignComplaint');

function assignComplaintHandler(fastify) {
  const assignComplaint = assignComplaintService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await assignComplaint({ params, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = assignComplaintHandler;
