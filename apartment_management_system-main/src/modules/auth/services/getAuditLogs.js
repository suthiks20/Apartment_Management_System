const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../repository/auth');
const { USERS, AUDIT_LOGS } = require('../commons/constants');

/**
 * UC-M11-09: Retrieve paginated audit logs.
 * SUPER_ADMIN sees all societies; ADMIN sees their own society only.
 */
function getAuditLogsService(fastify) {
  const { findAllAuditLogs } = authRepo(fastify);

  return async ({ query, callerRole, callerSocietyId, logTrace }) => {
    fastify.log.info({ message: 'get audit logs service', logTrace });
    const knex = await fastify.knex;

    if (callerRole !== USERS.ROLES.SUPER_ADMIN && callerRole !== USERS.ROLES.ADMIN) {
      throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
    }

    const { user_id, entity_type, action, page = 1, pageSize = 10 } = query;
    const filters = {};

    if (callerRole !== USERS.ROLES.SUPER_ADMIN) {
      filters[AUDIT_LOGS.COLUMNS.SOCIETY_ID] = callerSocietyId;
    }
    if (user_id) filters[AUDIT_LOGS.COLUMNS.USER_ID] = user_id;
    if (entity_type) filters[AUDIT_LOGS.COLUMNS.ENTITY_TYPE] = entity_type;
    if (action) filters[AUDIT_LOGS.COLUMNS.ACTION] = action;

    return findAllAuditLogs.call(knex, { filters, page: Number(page), pageSize: Number(pageSize), logTrace });
  };
}

module.exports = getAuditLogsService;
