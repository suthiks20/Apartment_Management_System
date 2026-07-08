const jwt = require('jsonwebtoken');
const authRepo = require('../repository/auth');
const { AUDIT_LOGS } = require('../commons/constants');

/**
 * UC-M11-04: Revoke a refresh token and record a logout audit entry.
 * JWT verification failures are silently ignored (best-effort logout).
 */
function logoutService(fastify) {
  const { findSessionByToken, revokeSession, insertAuditLog } = authRepo(fastify);

  return async ({ body, userId, societyId, logTrace }) => {
    fastify.log.info({ message: 'logout service', logTrace });
    const knex = await fastify.knex;

    try {
      jwt.verify(body.refresh_token, process.env.REFRESH_TOKEN_SECRET);
    } catch (err) {
      // best-effort logout — ignore JWT verification errors
    }

    const session = await findSessionByToken.call(knex, { refresh_token: body.refresh_token, logTrace });
    if (session) {
      await revokeSession.call(knex, { id: session.id, logTrace });
    }

    await insertAuditLog.call(knex, {
      input: {
        user_id: userId,
        society_id: societyId,
        action: AUDIT_LOGS.ACTIONS.LOGOUT,
        entity_type: 'auth',
        entity_id: userId
      },
      logTrace
    });

    return { message: 'Logged out successfully' };
  };
}

module.exports = logoutService;
