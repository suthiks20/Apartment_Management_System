const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');

function getAllPaymentsService(fastify) {
  return async ({ query, logTrace, user }) => {
    requireRole(FINANCE_ROLES.PAYMENT_READ, user.role);
    fastify.log.info({ message: 'getAllPayments service', logTrace });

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

    const { findAllPayments } = financialsRepo(fastify);

    const filters = {};
    if (query.unit_id) filters.unit_id = query.unit_id;
    if (query.block_id) filters.block_id = query.block_id;
    if (query.resident_id) filters.resident_id = query.resident_id;
    if (query.payment_mode) filters.payment_mode = query.payment_mode;
    if (query.status) filters.status = query.status;
    if (query.date_from) filters.date_from = query.date_from;
    if (query.date_to) filters.date_to = query.date_to;

    // PAYMENT_READ excludes RESIDENT (see commons/rbac.js FINANCE_ROLES), so no
    // resident self-scoping is required here today.

    const result = await findAllPayments.call(knex, {
      societyId,
      filters,
      page: query.page || 1,
      pageSize: query.pageSize || 10,
      logTrace,
    });

    return { success: true, ...result };
  };
}

module.exports = getAllPaymentsService;
