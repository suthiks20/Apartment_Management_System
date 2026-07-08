const CustomError = require('../../../app/errorHandler/CustomError');
const mobileVisitorsService = require('./service');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileVisitorRegisterHandler(fastify) {
  const { registerVisitor } = mobileVisitorsService(fastify);

  return async (request, reply) => {
    try {
      const result = await registerVisitor({ body: request.body, user: request.user, logTrace: request.logTrace });
      return reply.code(201).send(result);
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile visitor register handler');
    }
  };
}

function mobileVisitorQrCreateHandler(fastify) {
  const { createVisitorQr } = mobileVisitorsService(fastify);

  return async (request, reply) => {
    try {
      const result = await createVisitorQr({ body: request.body, user: request.user, logTrace: request.logTrace });
      return reply.code(201).send(result);
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile visitor QR create handler');
    }
  };
}

function mobileVisitorQrListHandler(fastify) {
  const { listVisitorQrCodes } = mobileVisitorsService(fastify);

  return async (request, reply) => {
    try {
      const result = await listVisitorQrCodes({ query: request.query, user: request.user, logTrace: request.logTrace });
      return reply.code(200).send(result);
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile visitor QR list handler');
    }
  };
}

module.exports = {
  mobileVisitorRegisterHandler,
  mobileVisitorQrCreateHandler,
  mobileVisitorQrListHandler,
};
