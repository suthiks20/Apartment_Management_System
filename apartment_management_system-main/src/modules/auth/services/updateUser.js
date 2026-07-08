const bcrypt = require('bcryptjs');
const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../repository/auth');
const { USERS, AUDIT_LOGS } = require('../commons/constants');

/**
 * UC-M11-07: Update user profile fields.
 * Password changes are re-hashed before persisting.
 */
function updateUserService(fastify) {
  const { findUserById, updateUserById, insertAuditLog } = authRepo(fastify);

  return async ({ body, params, callerRole, callerSocietyId, callerUserId, logTrace }) => {
    fastify.log.info({ message: 'update user service', logTrace });
    const knex = await fastify.knex;

    const existing = await findUserById.call(knex, { id: params.id, logTrace });
    if (!existing) {
      throw CustomError.create({ httpCode: 404, message: 'User not found', code: 'NOT_FOUND' });
    }

    if (callerRole !== USERS.ROLES.SUPER_ADMIN && existing.society_id !== callerSocietyId) {
      throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
    }

    if (body.role === USERS.ROLES.SUPER_ADMIN && callerRole !== USERS.ROLES.SUPER_ADMIN) {
      throw CustomError.create({ httpCode: 403, message: 'Cannot assign SUPER_ADMIN role', code: 'REQUEST_FORBIDDEN' });
    }

    const updatePayload = { ...body, updated_at: new Date(), updated_by: callerUserId };

    if (body.password) {
      updatePayload.password_hash = await bcrypt.hash(body.password, 12);
      delete updatePayload.password;
    }

    const updated = await updateUserById.call(knex, { id: params.id, input: updatePayload, logTrace });

    // Strip sensitive fields before returning
    // eslint-disable-next-line no-unused-vars
    const { password_hash, mfa_secret, ...safeUpdated } = updated;

    await insertAuditLog.call(knex, {
      input: {
        user_id: callerUserId,
        society_id: callerSocietyId,
        action: AUDIT_LOGS.ACTIONS.UPDATE,
        entity_type: USERS.NAME,
        entity_id: params.id,
        old_value: existing,
        new_value: body
      },
      logTrace
    });

    return safeUpdated;
  };
}

module.exports = updateUserService;
