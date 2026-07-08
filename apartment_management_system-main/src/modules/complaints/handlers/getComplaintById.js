const getComplaintByIdService = require('../services/getComplaintById');

function getComplaintByIdHandler(fastify) {
  const getComplaintById = getComplaintByIdService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const response = await getComplaintById({ params, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getComplaintByIdHandler;
