const getQRService = require('../services/getQR');

function getQRHandler(fastify) {
  const getQR = getQRService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const response = await getQR({ id: params.id, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getQRHandler;
