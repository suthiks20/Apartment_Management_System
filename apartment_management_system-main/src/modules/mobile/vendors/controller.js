const CustomError = require('../../../app/errorHandler/CustomError');
const mobileVendorsService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

function mobileVendorsListHandler(fastify) {
  const { listVendors } = mobileVendorsService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await listVendors({ society_id, query: request.query, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Vendors fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile vendors list handler');
    }
  };
}

function mobileVendorGetHandler(fastify) {
  const { getVendor } = mobileVendorsService(fastify);
  return async (request, reply) => {
    try {
      const data = await getVendor({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Vendor fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile vendor get handler');
    }
  };
}

function mobileVendorCreateHandler(fastify) {
  const { createVendor } = mobileVendorsService(fastify);
  return async (request, reply) => {
    try {
      const society_id = await resolveSocietyId(fastify, request);
      const data = await createVendor({ body: request.body, society_id, logTrace: request.logTrace });
      return reply.code(201).send(mobileSuccessResponse(data, 'Vendor created successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile vendor create handler');
    }
  };
}

function mobileVendorUpdateHandler(fastify) {
  const { updateVendor } = mobileVendorsService(fastify);
  return async (request, reply) => {
    try {
      const data = await updateVendor({ id: request.params.id, body: request.body, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Vendor updated successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile vendor update handler');
    }
  };
}

function mobileVendorDeleteHandler(fastify) {
  const { deleteVendor } = mobileVendorsService(fastify);
  return async (request, reply) => {
    try {
      const data = await deleteVendor({ id: request.params.id, logTrace: request.logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Vendor deleted successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile vendor delete handler');
    }
  };
}

module.exports = {
  mobileVendorsListHandler,
  mobileVendorGetHandler,
  mobileVendorCreateHandler,
  mobileVendorUpdateHandler,
  mobileVendorDeleteHandler,
};
