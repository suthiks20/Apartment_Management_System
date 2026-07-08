const CustomError = require('../../../app/errorHandler/CustomError');
const mobileComplianceService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileComplianceListHandler(fastify) {
  const { listCompliance } = mobileComplianceService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listCompliance({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Compliance documents fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile compliance list handler');
    }
  };
}

function mobileComplianceGetHandler(fastify) {
  const { getComplianceDoc } = mobileComplianceService(fastify);
  return async (request, reply) => {
    try {
      const data = await getComplianceDoc({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Compliance document fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile compliance get handler');
    }
  };
}

module.exports = { mobileComplianceListHandler, mobileComplianceGetHandler };
