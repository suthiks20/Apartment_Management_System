const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../repository/auth');
const { USERS } = require('../commons/constants');

/**
 * UC-M11-06: Retrieve a single user by UUID.
 * Non-SUPER_ADMIN callers are restricted to users in their own society.
 */
function getUserByIdService(fastify) {
  const { findUserById } = authRepo(fastify);

  return async ({ params, callerRole, callerSocietyId, logTrace }) => {
    fastify.log.info({ message: 'get user by id service', logTrace });
    const knex = await fastify.knex;

    const user = await findUserById.call(knex, { id: params.id, logTrace });
    if (!user) {
      throw CustomError.create({ httpCode: 404, message: 'User not found', code: 'NOT_FOUND' });
    }

    if (callerRole !== USERS.ROLES.SUPER_ADMIN && user.society_id !== callerSocietyId) {
      throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
    }

    return user;
  };
}

module.exports = getUserByIdService;
