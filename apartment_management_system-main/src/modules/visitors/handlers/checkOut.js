const checkOutService = require("../services/checkOut");

function checkOutHandler(fastify) {
  const doCheckOut = checkOutService(fastify);
  return async (request, reply) => {
    const { params, query, logTrace } = request;
    const response = await doCheckOut({ params, query, user: request.user, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = checkOutHandler;
