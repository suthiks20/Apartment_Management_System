const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');

function getAllExpensesService(fastify) {
  return async ({ query, logTrace, user }) => {
    requireRole(FINANCE_ROLES.EXPENSE_READ, user.role);
    fastify.log.info({ message: 'getAllExpenses service', logTrace });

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

    const { findAllExpenses } = financialsRepo(fastify);

    const filters = {};
    if (query.status) filters.status = query.status;
    if (query.category_id) filters.category_id = query.category_id;
    if (query.date_from) filters.date_from = query.date_from;
    if (query.date_to) filters.date_to = query.date_to;

    const result = await findAllExpenses.call(knex, {
      societyId,
      filters,
      page: query.page || 1,
      pageSize: query.pageSize || 10,
      logTrace,
    });

    return { success: true, ...result };
  };
}

module.exports = getAllExpensesService;
