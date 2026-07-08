const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../repository/auth');
const { USERS, AUDIT_LOGS } = require('../commons/constants');

/**
 * UC-M11-02: Authenticate a user and return a JWT access token + refresh token.
 */
function loginService(fastify) {
  const { findUserByEmailWithPassword, createSession, updateUserById, insertAuditLog } = authRepo(fastify);

  return async ({ body, ipAddress, userAgent, logTrace }) => {
    fastify.log.info({ message: 'login service', logTrace });
    const knex = await fastify.knex;

    const user = await findUserByEmailWithPassword.call(knex, { email: body.email, logTrace });
    if (!user) {
      throw CustomError.create({ httpCode: 401, message: 'Invalid email or password', code: 'UNAUTHORIZED' });
    }

    if (!user.is_active) {
      throw CustomError.create({ httpCode: 403, message: 'Account is deactivated', code: 'REQUEST_FORBIDDEN' });
    }

    const valid = await bcrypt.compare(body.password, user.password_hash);
    if (!valid) {
      throw CustomError.create({ httpCode: 401, message: 'Invalid email or password', code: 'UNAUTHORIZED' });
    }

    // Resolve permissions from dynamic role or stored permissions
    let resolvedPermissions = [];
    if (user.role === 'SUPER_ADMIN') {
      resolvedPermissions = ['*'];
    } else if (user.role_id) {
      try {
        const roleRow = await knex('roles').where({ id: user.role_id }).first();
        if (roleRow) {
          resolvedPermissions = typeof roleRow.permissions === 'string'
            ? JSON.parse(roleRow.permissions)
            : (roleRow.permissions || []);
        }
      } catch (_) { /* fallback to stored permissions */ }
    }
    if (!resolvedPermissions.length && user.permissions) {
      resolvedPermissions = typeof user.permissions === 'string'
        ? JSON.parse(user.permissions)
        : (user.permissions || []);
    }

    // Resolve resident_type/unit_id/owner_resident_id from the residents table the
    // same way residentView.js does (users.resident_id -> residents), so the JWT can
    // carry self-scoping fields without every module doing its own lookup.
    let residentType = null;
    let unitId = null;
    let ownerResidentId = null;
    if (user.resident_id) {
      const residentRow = await knex('residents')
        .select('resident_type', 'unit_id', 'owner_resident_id')
        .where(knex.raw('resident_id::text = ?', [user.resident_id]))
        .whereNull('deleted_at')
        .first();
      if (residentRow) {
        residentType = residentRow.resident_type;
        unitId = residentRow.unit_id;
        ownerResidentId = residentRow.owner_resident_id;
      }
    }

    // Issue short-lived access token
    const accessToken = jwt.sign(
      {
        user_id: user.id,
        role: user.role,
        society_id: user.society_id,
        email: user.email,
        resident_id: user.resident_id || null,
        staff_id: user.staff_id || null,
        resident_type: residentType,
        unit_id: unitId,
        owner_resident_id: ownerResidentId
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    // Issue long-lived refresh token
    const refreshToken = jwt.sign(
      { user_id: user.id, session_type: 'refresh' },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d' }
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await createSession.call(knex, {
      input: {
        user_id: user.id,
        refresh_token: refreshToken,
        expires_at: expiresAt,
        ip_address: ipAddress || null,
        user_agent: userAgent || null
      },
      logTrace
    });

    await updateUserById.call(knex, {
      id: user.id,
      input: { [USERS.COLUMNS.LAST_LOGIN_AT]: new Date() },
      logTrace
    });

    await insertAuditLog.call(knex, {
      input: {
        user_id: user.id,
        society_id: user.society_id,
        action: AUDIT_LOGS.ACTIONS.LOGIN,
        entity_type: 'auth',
        entity_id: user.id,
        ip_address: ipAddress || null,
        user_agent: userAgent || null
      },
      logTrace
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: 900,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        role_id: user.role_id || null,
        society_id: user.society_id,
        permissions: resolvedPermissions
      }
    };
  };
}

module.exports = loginService;
