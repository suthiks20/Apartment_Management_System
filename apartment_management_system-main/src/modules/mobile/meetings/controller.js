const CustomError = require('../../../app/errorHandler/CustomError');
const mobileMeetingsService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileMeetingsListHandler(fastify) {
  const { listMeetings } = mobileMeetingsService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listMeetings({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Meetings fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile meetings list handler');
    }
  };
}

function mobileMeetingGetHandler(fastify) {
  const { getMeeting } = mobileMeetingsService(fastify);
  return async (request, reply) => {
    try {
      const data = await getMeeting({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Meeting fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile meeting get handler');
    }
  };
}

module.exports = { mobileMeetingsListHandler, mobileMeetingGetHandler };
