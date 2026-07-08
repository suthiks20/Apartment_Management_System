const listComplaintsService = require('../services/listComplaints');

function listComplaintsHandler(fastify) {
  const listComplaints = listComplaintsService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await listComplaints({ query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = listComplaintsHandler;
