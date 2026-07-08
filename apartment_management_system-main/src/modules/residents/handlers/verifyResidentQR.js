const verifyResidentQRService = require('../services/verifyResidentQR');

function verifyResidentQRHandler(fastify) {
  const verifyResidentQR = verifyResidentQRService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const response = await verifyResidentQR({ qr_payload: query.token, logTrace });
    return reply.code(200).send({ success: true, data: response });
  };
}

module.exports = verifyResidentQRHandler;
