const moveOutService = require('../services/moveOut');

function moveOutHandler(fastify) {
  const moveOut = moveOutService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await moveOut({ id: params.id, body: body || {}, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = moveOutHandler;
