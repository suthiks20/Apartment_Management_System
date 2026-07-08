const CustomError = require('../../../app/errorHandler/CustomError');
const mobileSecurityDashboardService = require('./service');
const { mobileSecurityScannerService } = require('./service');
const { mobileSuccessResponse } = require('../common/response');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileSecurityScanCheckInHandler(fastify) {
  const { scanVisitorCheckIn } = mobileSecurityScannerService(fastify);

  return async (request, reply) => {
    try {
      const result = await scanVisitorCheckIn({
        params: request.params, body: request.body, user: request.user, logTrace: request.logTrace,
      });
      return reply.code(200).send(result);
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile security scan check-in handler');
    }
  };
}

function mobileSecurityScanCheckOutHandler(fastify) {
  const { scanVisitorCheckOut } = mobileSecurityScannerService(fastify);

  return async (request, reply) => {
    try {
      const result = await scanVisitorCheckOut({
        params: request.params, query: request.query, user: request.user, logTrace: request.logTrace,
      });
      return reply.code(200).send(result);
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile security scan check-out handler');
    }
  };
}

function mobileSecurityScanResidentQrHandler(fastify) {
  const { scanResidentQr } = mobileSecurityScannerService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await scanResidentQr({ qr_payload: request.query.token, logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Resident QR verified successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile security scan resident-qr handler');
    }
  };
}

function mobileSecurityDashboardHandler(fastify) {
  const getMobileSecurityDashboard = mobileSecurityDashboardService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;

      const data = await getMobileSecurityDashboard({
        query: request.query,
        user: request.user,
        logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile security dashboard handler');
      return reply.code(500).send({
        error: true,
        message: error.message || 'Failed to fetch mobile security dashboard',
        code: 500,
      });
    }
  };
}

module.exports = mobileSecurityDashboardHandler;
module.exports.mobileSecurityScanCheckInHandler = mobileSecurityScanCheckInHandler;
module.exports.mobileSecurityScanCheckOutHandler = mobileSecurityScanCheckOutHandler;
module.exports.mobileSecurityScanResidentQrHandler = mobileSecurityScanResidentQrHandler;
