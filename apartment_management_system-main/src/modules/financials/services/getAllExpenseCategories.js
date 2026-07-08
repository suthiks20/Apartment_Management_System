const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');

function getAllExpenseCategoriesService(fastify) {
  return async ({ query, logTrace, user }) => {
    requireRole(FINANCE_ROLES.EXPENSE_CAT_READ, user.role);
    fastify.log.info({ message: 'getAllExpenseCategories service', logTrace });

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

    const { findAllExpenseCategories } = financialsRepo(fastify);

    return findAllExpenseCategories.call(knex, {
      societyId,
      page: query.page || 1,
      pageSize: query.pageSize || 10,
      logTrace,
    });
  };
}

module.exports = getAllExpenseCategoriesService;
