const authRepo = require('../repository/auth');
const { USERS } = require('../commons/constants');

/**
 * UC-M11-05: List users with optional filters.
 * SUPER_ADMIN sees all users; other roles are scoped to their own society.
 */
function getUsersService(fastify) {
  const { findAllUsers } = authRepo(fastify);

  return async ({ query, callerRole, callerSocietyId, logTrace }) => {
    fastify.log.info({ message: 'get users service', logTrace });
    const knex = await fastify.knex;

    const { role, is_active, page = 1, pageSize = 10 } = query;
    const filters = {};

    if (callerRole !== USERS.ROLES.SUPER_ADMIN) {
      filters[USERS.COLUMNS.SOCIETY_ID] = callerSocietyId;
    }
    if (role) filters[USERS.COLUMNS.ROLE] = role;
    if (is_active !== undefined) filters[USERS.COLUMNS.IS_ACTIVE] = is_active;

    return findAllUsers.call(knex, { filters, page: Number(page), pageSize: Number(pageSize), logTrace });
  };
}

module.exports = getUsersService;
