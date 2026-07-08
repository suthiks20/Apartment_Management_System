const jwt = require('jsonwebtoken');
const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../repository/auth');
const { AUDIT_LOGS } = require('../commons/constants');

/**
 * UC-M11-03: Rotate refresh token — revoke old session and issue a new token pair.
 */
function refreshService(fastify) {
  const { findSessionByToken, revokeSession, createSession, findUserById, insertAuditLog } = authRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: 'refresh service', logTrace });
    const knex = await fastify.knex;

    let decoded;
    try {
      decoded = jwt.verify(body.refresh_token, process.env.REFRESH_TOKEN_SECRET);
    } catch (err) {
      throw CustomError.create({ httpCode: 401, message: 'Invalid or expired refresh token', code: 'UNAUTHORIZED' });
    }

    const session = await findSessionByToken.call(knex, { refresh_token: body.refresh_token, logTrace });
    if (!session || session.is_revoked) {
      throw CustomError.create({ httpCode: 401, message: 'Invalid or expired refresh token', code: 'UNAUTHORIZED' });
    }

    if (new Date(session.expires_at) < new Date()) {
      throw CustomError.create({ httpCode: 401, message: 'Refresh token has expired', code: 'UNAUTHORIZED' });
    }

    const user = await findUserById.call(knex, { id: decoded.user_id, logTrace });
    if (!user || !user.is_active) {
      throw CustomError.create({ httpCode: 401, message: 'Invalid or expired refresh token', code: 'UNAUTHORIZED' });
    }

    // Revoke old session (token rotation)
    await revokeSession.call(knex, { id: session.id, logTrace });

    // Issue new access token
    const accessToken = jwt.sign(
      { user_id: user.id, role: user.role, society_id: user.society_id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    // Issue new refresh token
    const newRefreshToken = jwt.sign(
      { user_id: user.id, session_type: 'refresh' },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d' }
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await createSession.call(knex, {
      input: {
        user_id: user.id,
        refresh_token: newRefreshToken,
        expires_at: expiresAt
      },
      logTrace
    });

    await insertAuditLog.call(knex, {
      input: {
        user_id: user.id,
        society_id: user.society_id,
        action: AUDIT_LOGS.ACTIONS.REFRESH,
        entity_type: 'auth',
        entity_id: user.id
      },
      logTrace
    });

    return {
      access_token: accessToken,
      refresh_token: newRefreshToken,
      token_type: 'Bearer',
      expires_in: 900
    };
  };
}

module.exports = refreshService;
