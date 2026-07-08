const checkInService = require("../services/checkIn");

function checkInHandler(fastify) {
  const doCheckIn = checkInService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await doCheckIn({ params, body, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = checkInHandler;
