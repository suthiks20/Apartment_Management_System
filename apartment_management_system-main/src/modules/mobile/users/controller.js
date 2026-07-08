const CustomError = require('../../../app/errorHandler/CustomError');
const mobileUsersService = require('./service');
const { assertSupportedFilter } = require('./service');
const { mobileSuccessResponse } = require('../common/response');

async function resolveSocietyId(fastify, request) {
  let society_id = request.query.society_id ?? request.user.society_id;
  if (!society_id) {
    const knex = await fastify.knex;
    const first = await knex('societies').select('society_id').orderBy('society_id').first();
    society_id = first?.society_id ?? 1;
  }
  return Number(society_id);
}

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({
    error: true,
    message: error.message || logMessage,
    code: 500,
  });
}

function mobileUsersListHandler(fastify) {
  const { listUsers } = mobileUsersService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const filter = request.query.filter || 'all';

      assertSupportedFilter(filter);

      const society_id = await resolveSocietyId(fastify, request);

      const data = await listUsers({
        filter, society_id, user: request.user, logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile users list handler');
    }
  };
}

function mobileCreateUserHandler(fastify) {
  const { createUser } = mobileUsersService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = await resolveSocietyId(fastify, request);

      const data = await createUser({
        body: request.body, society_id, user: request.user, logTrace,
      });

      return reply.code(201).send(mobileSuccessResponse(data, 'User created successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile create user handler');
    }
  };
}

function mobileGetUserByIdHandler(fastify) {
  const { getUserById } = mobileUsersService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await getUserById({
        id: request.params.id,
        callerRole: request.user.role,
        callerSocietyId: request.user.society_id,
        logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data, 'User fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile get user by id handler');
    }
  };
}

function mobileUpdateUserHandler(fastify) {
  const { updateUser } = mobileUsersService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = await resolveSocietyId(fastify, request);

      const data = await updateUser({
        id: request.params.id,
        body: request.body,
        society_id,
        callerRole: request.user.role,
        callerSocietyId: request.user.society_id,
        callerUserId: request.user.user_id,
        logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data, 'User updated successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile update user handler');
    }
  };
}

function mobileDeleteUserHandler(fastify) {
  const { deleteUser } = mobileUsersService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await deleteUser({
        id: request.params.id,
        callerRole: request.user.role,
        callerSocietyId: request.user.society_id,
        callerUserId: request.user.user_id,
        logTrace,
      });

      return reply.code(200).send(mobileSuccessResponse(data, 'User deleted successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile delete user handler');
    }
  };
}

module.exports = {
  mobileUsersListHandler,
  mobileCreateUserHandler,
  mobileGetUserByIdHandler,
  mobileUpdateUserHandler,
  mobileDeleteUserHandler,
};
