const CustomError = require('../../../app/errorHandler/CustomError');
const mobileNoticesService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileNoticesListHandler(fastify) {
  const { listNotices } = mobileNoticesService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listNotices({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Notices fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile notices list handler');
    }
  };
}

function mobileNoticeGetHandler(fastify) {
  const { getNotice } = mobileNoticesService(fastify);
  return async (request, reply) => {
    try {
      const data = await getNotice({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Notice fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile notice get handler');
    }
  };
}

module.exports = { mobileNoticesListHandler, mobileNoticeGetHandler };
