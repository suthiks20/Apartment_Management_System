const updateComplaintStatusService = require('../services/updateComplaintStatus');

function updateComplaintStatusHandler(fastify) {
  const updateComplaintStatus = updateComplaintStatusService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await updateComplaintStatus({ params, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = updateComplaintStatusHandler;
