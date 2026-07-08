const CustomError = require('../../../app/errorHandler/CustomError');
const mobileComplaintsAnalyticsService = require('./service');
const { mobileComplaintsCrudService } = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileComplaintsAnalyticsHandler(fastify) {
  const getMobileComplaintsAnalytics = mobileComplaintsAnalyticsService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;

      const data = await getMobileComplaintsAnalytics({
        query: request.query,
        user: request.user,
        logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile complaints analytics handler');
      return reply.code(500).send({
        error: true,
        message: error.message || 'Failed to fetch mobile complaints analytics',
        code: 500,
      });
    }
  };
}

function mobileComplaintsListHandler(fastify) {
  const { listMyComplaints } = mobileComplaintsCrudService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listMyComplaints({
        query: request.query, user: request.user, society_id, logTrace,
      });
      return reply.code(200).send(mobileSuccessResponse(data, 'Complaints fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile complaints list handler');
    }
  };
}

function mobileComplaintGetHandler(fastify) {
  const { getComplaint } = mobileComplaintsCrudService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await getComplaint({ id: request.params.id, logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Complaint fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile complaint get handler');
    }
  };
}

function mobileComplaintCreateHandler(fastify) {
  const { createMyComplaint } = mobileComplaintsCrudService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = await resolveSocietyId(fastify, request);
      const data = await createMyComplaint({
        body: request.body, user: request.user, society_id, logTrace,
      });
      return reply.code(201).send(mobileSuccessResponse(data, 'Complaint created successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile complaint create handler');
    }
  };
}

module.exports = mobileComplaintsAnalyticsHandler;
module.exports.mobileComplaintsListHandler = mobileComplaintsListHandler;
module.exports.mobileComplaintGetHandler = mobileComplaintGetHandler;
module.exports.mobileComplaintCreateHandler = mobileComplaintCreateHandler;
