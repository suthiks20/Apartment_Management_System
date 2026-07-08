const { logQuery } = require('../../../app/commons/helpers');
const { USERS, SESSIONS, AUDIT_LOGS } = require('../commons/constants');

/** Safe user columns — excludes password_hash and mfa_secret */
const SAFE_USER_COLUMNS = [
  `${USERS.NAME}.${USERS.COLUMNS.ID}`,
  `${USERS.NAME}.${USERS.COLUMNS.SOCIETY_ID}`,
  `${USERS.NAME}.${USERS.COLUMNS.FULL_NAME}`,
  `${USERS.NAME}.${USERS.COLUMNS.EMAIL}`,
  `${USERS.NAME}.${USERS.COLUMNS.MOBILE}`,
  `${USERS.NAME}.${USERS.COLUMNS.ROLE}`,
  `${USERS.NAME}.role_id`,
  `${USERS.NAME}.permissions`,
  `${USERS.NAME}.resident_id`,
  `${USERS.NAME}.staff_id`,
  `${USERS.NAME}.${USERS.COLUMNS.IS_ACTIVE}`,
  `${USERS.NAME}.${USERS.COLUMNS.MFA_ENABLED}`,
  `${USERS.NAME}.${USERS.COLUMNS.LAST_LOGIN_AT}`,
  `${USERS.NAME}.${USERS.COLUMNS.CREATED_AT}`,
  `${USERS.NAME}.${USERS.COLUMNS.UPDATED_AT}`,
  `${USERS.NAME}.${USERS.COLUMNS.CREATED_BY}`,
  `${USERS.NAME}.${USERS.COLUMNS.UPDATED_BY}`
];

function authRepo(fastify) {
  /**
   * Insert a new user and return safe columns (no password_hash).
   */
  async function createUser({ input, logTrace }) {
    const knex = this;
    const query = knex(USERS.NAME)
      .returning(SAFE_USER_COLUMNS.map(c => c.split('.')[1]))
      .insert(input);
    logQuery({ logger: fastify.log, query, context: 'Create User', logTrace });
    const response = await query;
    return response[0];
  }

  /**
   * Find an active user by email (safe columns only).
   */
  async function findUserByEmail({ email, logTrace }) {
    const knex = this;
    const safeColumns = SAFE_USER_COLUMNS.map(c => c.split('.')[1]);
    const query = knex(USERS.NAME)
      .select(safeColumns)
      .where({ [USERS.COLUMNS.EMAIL]: email, [USERS.COLUMNS.IS_ACTIVE]: true })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find User By Email', logTrace });
    return query;
  }

  /**
   * Find a user by email including password_hash (used for authentication only).
   */
  async function findUserByEmailWithPassword({ email, logTrace }) {
    const knex = this;
    const query = knex(USERS.NAME)
      .select('*')
      .where({ [USERS.COLUMNS.EMAIL]: email })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find User By Email With Password', logTrace });
    return query;
  }

  /**
   * Find a user by primary key (safe columns only).
   */
  async function findUserById({ id, logTrace }) {
    const knex = this;
    const safeColumns = SAFE_USER_COLUMNS.map(c => c.split('.')[1]);
    const query = knex(USERS.NAME)
      .select(safeColumns)
      .where({ [USERS.COLUMNS.ID]: id })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find User By Id', logTrace });
    return query;
  }

  /**
   * Return a paginated list of users matching the given filters.
   * Uses manual offset/limit since no paginator plugin is registered.
   */
  async function findAllUsers({ filters = {}, page = 1, pageSize = 10, logTrace }) {
    const knex = this;
    const safeColumns = SAFE_USER_COLUMNS.map(c => c.split('.')[1]);
    const offset = (page - 1) * pageSize;

    const query = knex(USERS.NAME)
      .select(safeColumns)
      .where(filters)
      .orderBy(USERS.COLUMNS.CREATED_AT, 'desc')
      .limit(pageSize)
      .offset(offset);
    logQuery({ logger: fastify.log, query, context: 'Find All Users', logTrace });
    return query;
  }

  /**
   * Update a user by primary key and return the full updated row.
   */
  async function updateUserById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(USERS.NAME)
      .where({ [USERS.COLUMNS.ID]: id })
      .returning('*')
      .update(input);
    logQuery({ logger: fastify.log, query, context: 'Update User By Id', logTrace });
    const response = await query;
    return response[0];
  }

  /**
   * Insert a new session record and return it.
   */
  async function createSession({ input, logTrace }) {
    const knex = this;
    const query = knex(SESSIONS.NAME).returning('*').insert(input);
    logQuery({ logger: fastify.log, query, context: 'Create Session', logTrace });
    const response = await query;
    return response[0];
  }

  /**
   * Find an active (non-revoked) session by refresh token.
   */
  async function findSessionByToken({ refresh_token, logTrace }) {
    const knex = this;
    const query = knex(SESSIONS.NAME)
      .where({
        [SESSIONS.COLUMNS.REFRESH_TOKEN]: refresh_token,
        [SESSIONS.COLUMNS.IS_REVOKED]: false
      })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Session By Token', logTrace });
    return query;
  }

  /**
   * Mark a single session as revoked.
   */
  async function revokeSession({ id, logTrace }) {
    const knex = this;
    const query = knex(SESSIONS.NAME)
      .where({ [SESSIONS.COLUMNS.ID]: id })
      .update({ [SESSIONS.COLUMNS.IS_REVOKED]: true });
    logQuery({ logger: fastify.log, query, context: 'Revoke Session', logTrace });
    return query;
  }

  /**
   * Revoke all active sessions for a given user.
   */
  async function revokeAllUserSessions({ user_id, logTrace }) {
    const knex = this;
    const query = knex(SESSIONS.NAME)
      .where({ [SESSIONS.COLUMNS.USER_ID]: user_id })
      .update({ [SESSIONS.COLUMNS.IS_REVOKED]: true });
    logQuery({ logger: fastify.log, query, context: 'Revoke All User Sessions', logTrace });
    return query;
  }

  /**
   * Insert an audit log entry and return it.
   */
  async function insertAuditLog({ input, logTrace }) {
    const knex = this;
    const query = knex(AUDIT_LOGS.NAME).returning('*').insert(input);
    logQuery({ logger: fastify.log, query, context: 'Insert Audit Log', logTrace });
    const response = await query;
    return response[0];
  }

  /**
   * Return a paginated list of audit logs matching the given filters.
   * Uses manual offset/limit since no paginator plugin is registered.
   */
  async function findAllAuditLogs({ filters = {}, page = 1, pageSize = 10, logTrace }) {
    const knex = this;
    const offset = (page - 1) * pageSize;
    const query = knex(AUDIT_LOGS.NAME)
      .leftJoin(USERS.NAME, `${AUDIT_LOGS.NAME}.${AUDIT_LOGS.COLUMNS.USER_ID}`, `${USERS.NAME}.${USERS.COLUMNS.ID}`)
      .select(`${AUDIT_LOGS.NAME}.*`, knex.raw(`${USERS.NAME}.${USERS.COLUMNS.EMAIL} as user_email`))
      .where(filters)
      .orderBy(`${AUDIT_LOGS.NAME}.${AUDIT_LOGS.COLUMNS.CREATED_AT}`, 'desc')
      .limit(pageSize)
      .offset(offset);
    logQuery({ logger: fastify.log, query, context: 'Find All Audit Logs', logTrace });
    return query;
  }

  return {
    createUser,
    findUserByEmail,
    findUserByEmailWithPassword,
    findUserById,
    findAllUsers,
    updateUserById,
    createSession,
    findSessionByToken,
    revokeSession,
    revokeAllUserSessions,
    insertAuditLog,
    findAllAuditLogs
  };
}

module.exports = authRepo;
