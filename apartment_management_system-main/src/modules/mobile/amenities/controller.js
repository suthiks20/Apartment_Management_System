const CustomError = require('../../../app/errorHandler/CustomError');
const mobileAmenitiesService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileAmenitiesListHandler(fastify) {
  const { listAmenities } = mobileAmenitiesService(fastify);
  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listAmenities({ society_id, query: request.query, logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Amenities fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile amenities list handler');
    }
  };
}

function mobileAmenityGetHandler(fastify) {
  const { getAmenity } = mobileAmenitiesService(fastify);
  return async (request, reply) => {
    try {
      const data = await getAmenity({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Amenity fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile amenity get handler');
    }
  };
}

function mobileAmenityCreateHandler(fastify) {
  const { createAmenity } = mobileAmenitiesService(fastify);
  return async (request, reply) => {
    try {
      const data = await createAmenity({ body: request.body, logTrace: request.logTrace });
      return reply.code(201).send(mobileSuccessResponse(data, 'Amenity created successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile amenity create handler');
    }
  };
}

function mobileAmenityUpdateHandler(fastify) {
  const { updateAmenity } = mobileAmenitiesService(fastify);
  return async (request, reply) => {
    try {
      const data = await updateAmenity({ id: request.params.id, body: request.body, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Amenity updated successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile amenity update handler');
    }
  };
}

function mobileAmenityDeleteHandler(fastify) {
  const { deleteAmenity } = mobileAmenitiesService(fastify);
  return async (request, reply) => {
    try {
      const data = await deleteAmenity({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Amenity deleted successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile amenity delete handler');
    }
  };
}

module.exports = {
  mobileAmenitiesListHandler,
  mobileAmenityGetHandler,
  mobileAmenityCreateHandler,
  mobileAmenityUpdateHandler,
  mobileAmenityDeleteHandler,
};
