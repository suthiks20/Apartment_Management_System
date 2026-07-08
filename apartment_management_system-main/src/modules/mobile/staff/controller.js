const CustomError = require('../../../app/errorHandler/CustomError');
const mobileStaffService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileStaffListHandler(fastify) {
  const { listStaff } = mobileStaffService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listStaff({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Staff directory fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile staff list handler');
    }
  };
}

function mobileStaffGetHandler(fastify) {
  const { getStaffMember } = mobileStaffService(fastify);
  return async (request, reply) => {
    try {
      const data = await getStaffMember({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Staff member fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile staff get handler');
    }
  };
}

function mobileStaffAttendanceListHandler(fastify) {
  const { listAttendance } = mobileStaffService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listAttendance({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Attendance fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile staff attendance list handler');
    }
  };
}

function mobileStaffAttendanceSummaryHandler(fastify) {
  const { getAttendanceSummary } = mobileStaffService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await getAttendanceSummary({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Attendance summary fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile staff attendance summary handler');
    }
  };
}

function mobileStaffAttendanceCreateHandler(fastify) {
  const { markAttendance } = mobileStaffService(fastify);
  return async (request, reply) => {
    try {
      const data = await markAttendance({ body: request.body, logTrace: request.logTrace });
      return reply.code(201).send(mobileSuccessResponse(data, 'Attendance marked successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile staff attendance create handler');
    }
  };
}

module.exports = {
  mobileStaffListHandler,
  mobileStaffGetHandler,
  mobileStaffAttendanceListHandler,
  mobileStaffAttendanceSummaryHandler,
  mobileStaffAttendanceCreateHandler,
};
