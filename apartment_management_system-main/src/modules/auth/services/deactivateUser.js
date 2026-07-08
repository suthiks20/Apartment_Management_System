const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../repository/auth');
const { USERS, AUDIT_LOGS } = require('../commons/constants');

/**
 * UC-M11-08: Deactivate a user account and revoke all their active sessions.
 * A caller cannot deactivate their own account.
 */
function deactivateUserService(fastify) {
  const { findUserById, updateUserById, revokeAllUserSessions, insertAuditLog } = authRepo(fastify);

  return async ({ params, callerRole, callerSocietyId, callerUserId, logTrace }) => {
    fastify.log.info({ message: 'deactivate user service', logTrace });
    const knex = await fastify.knex;

    const existing = await findUserById.call(knex, { id: params.id, logTrace });
    if (!existing) {
      throw CustomError.create({ httpCode: 404, message: 'User not found', code: 'NOT_FOUND' });
    }

    if (params.id === callerUserId) {
      throw CustomError.create({ httpCode: 422, message: 'Cannot deactivate your own account', code: 'UNPROCESSABLE_ENTITY' });
    }

    if (callerRole !== USERS.ROLES.SUPER_ADMIN && existing.society_id !== callerSocietyId) {
      throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
    }

    await updateUserById.call(knex, {
      id: params.id,
      input: {
        [USERS.COLUMNS.IS_ACTIVE]: false,
        [USERS.COLUMNS.DELETED_AT]: new Date(),
        [USERS.COLUMNS.UPDATED_AT]: new Date(),
        [USERS.COLUMNS.UPDATED_BY]: callerUserId
      },
      logTrace
    });

    await revokeAllUserSessions.call(knex, { user_id: params.id, logTrace });

    await insertAuditLog.call(knex, {
      input: {
        user_id: callerUserId,
        society_id: callerSocietyId,
        action: AUDIT_LOGS.ACTIONS.DEACTIVATE,
        entity_type: USERS.NAME,
        entity_id: params.id
      },
      logTrace
    });

    return { message: 'User deactivated successfully' };
  };
}

module.exports = deactivateUserService;
