const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');

function getAllMaintenanceHeadsService(fastify) {
  return async ({ query, logTrace, user }) => {
    requireRole(FINANCE_ROLES.MAINTENANCE_READ, user.role);
    fastify.log.info({ message: 'getAllMaintenanceHeads service', logTrace });

    const knex = await fastify.knex;

    let societyId;
    if (user.role === 'SUPER_ADMIN') {
      if (!query.society_id) {
        throw CustomError.create({ httpCode: 422, message: 'society_id is required for SUPER_ADMIN', code: 'UNPROCESSABLE_ENTITY' });
      }
      societyId = Number(query.society_id);
    } else {
      societyId = user.society_id;
    }

    const { findAllMaintenanceHeads } = financialsRepo(fastify);

    const filters = {};
    if (query.head_type) filters.head_type = query.head_type;
    if (query.frequency) filters.frequency = query.frequency;

    return findAllMaintenanceHeads.call(knex, {
      societyId,
      filters,
      page: query.page || 1,
      pageSize: query.pageSize || 10,
      logTrace,
    });
  };
}

module.exports = getAllMaintenanceHeadsService;
