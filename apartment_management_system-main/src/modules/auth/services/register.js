const bcrypt = require('bcryptjs');
const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../repository/auth');
const { USERS, AUDIT_LOGS } = require('../commons/constants');

/**
 * UC-M11-01: Register a new user.
 * Only SUPER_ADMIN callers are permitted to create users.
 */
function registerService(fastify) {
  const { findUserByEmail, createUser, insertAuditLog } = authRepo(fastify);

  return async ({ body, callerRole, logTrace }) => {
    fastify.log.info({ message: 'register service', logTrace });
    const knex = await fastify.knex;

    if (callerRole !== USERS.ROLES.SUPER_ADMIN) {
      throw CustomError.create({ httpCode: 403, message: 'Only SUPER_ADMIN can register users', code: 'REQUEST_FORBIDDEN' });
    }

    const existing = await findUserByEmail.call(knex, { email: body.email, logTrace });
    if (existing) {
      throw CustomError.create({ httpCode: 409, message: 'Email already registered', code: 'CONFLICT' });
    }

    const password_hash = await bcrypt.hash(body.password, 12);
    // eslint-disable-next-line no-unused-vars
    const { password, ...rest } = body;
    const newUser = await createUser.call(knex, { input: { ...rest, password_hash }, logTrace });

    await insertAuditLog.call(knex, {
      input: {
        action: AUDIT_LOGS.ACTIONS.REGISTER,
        entity_type: USERS.NAME,
        entity_id: newUser.id,
        new_value: { email: newUser.email, role: newUser.role }
      },
      logTrace
    });

    return newUser;
  };
}

module.exports = registerService;
