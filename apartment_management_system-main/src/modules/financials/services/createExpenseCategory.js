const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { EXPENSE_CATEGORIES } = require('../commons/constants');

function createExpenseCategoryService(fastify) {
  return async ({ body, logTrace, user }) => {
    requireRole(FINANCE_ROLES.EXPENSE_CAT_WRITE, user.role);
    fastify.log.info({ message: 'createExpenseCategory service', logTrace });

    const knex = await fastify.knex;
    const societyId = user.society_id;

    const { createExpenseCategory: repoCreate } = financialsRepo(fastify);

    const duplicate = await knex(EXPENSE_CATEGORIES.NAME)
      .where({ society_id: societyId, category_name: body.category_name, is_active: true })
      .first();
    if (duplicate) {
      throw CustomError.create({ httpCode: 409, message: 'Expense category already exists', code: 'CONFLICT' });
    }

    const input = {
      society_id: societyId,
      category_name: body.category_name,
      created_by: user.user_id,
    };

    return repoCreate.call(knex, { input, logTrace });
  };
}

module.exports = createExpenseCategoryService;
