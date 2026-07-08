const CustomError = require('../../../app/errorHandler/CustomError');
const mobileVehiclesService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileVehicleCreateHandler(fastify) {
  const { registerVehicle } = mobileVehiclesService(fastify);
  return async (request, reply) => {
    try {
      const data = await registerVehicle({ body: request.body, logTrace: request.logTrace });
      return reply.code(201).send(mobileSuccessResponse(data, 'Vehicle registered successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile vehicle create handler');
    }
  };
}

function mobileVehiclesListHandler(fastify) {
  const { listVehicles } = mobileVehiclesService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listVehicles({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Vehicle history fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile vehicles list handler');
    }
  };
}

module.exports = { mobileVehicleCreateHandler, mobileVehiclesListHandler };
