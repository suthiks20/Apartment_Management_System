const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { EXPENSES, EXPENSE_CATEGORIES, AUDIT_LOGS } = require('../commons/constants');

// TODO: Add EXPENSE_APPROVAL_THRESHOLD to envSchemas.js — requires modification outside this module boundary.

function createExpenseService(fastify) {
  return async ({ body, logTrace, user }) => {
    requireRole(FINANCE_ROLES.EXPENSE_CREATE, user.role);
    fastify.log.info({ message: 'createExpense service', logTrace });

    const knex = await fastify.knex;
    const societyId = user.society_id;

    const { findExpenseCategoryById, createExpense: repoCreate } = financialsRepo(fastify);

    const category = await findExpenseCategoryById.call(knex, { id: body.category_id, societyId, logTrace });
    if (!category || !category.is_active) {
      throw CustomError.create({ httpCode: 404, message: 'Expense category not found', code: 'NOT_FOUND' });
    }

    if (body.vendor_id) {
      const vendor = await knex('vendors').where({ id: body.vendor_id, is_active: true }).first();
      if (!vendor) throw CustomError.create({ httpCode: 404, message: 'Vendor not found', code: 'NOT_FOUND' });
    }

    const threshold = Number(process.env.EXPENSE_APPROVAL_THRESHOLD) || 5000;
    fastify.log.info({ message: 'Expense approval threshold resolved', threshold, logTrace });
    const status = body.amount > threshold ? EXPENSES.STATUS.PENDING : EXPENSES.STATUS.APPROVED;

    const input = {
      society_id: societyId,
      category_id: body.category_id,
      vendor_id: body.vendor_id || null,
      expense_date: body.expense_date,
      description: body.description,
      amount: body.amount,
      gst_amount: body.gst_amount || 0,
      bill_url: body.bill_url || null,
      status,
      created_by: user.user_id,
    };

    const expense = await repoCreate.call(knex, { input, logTrace });

    try {
      await knex(AUDIT_LOGS.NAME).insert({
        id: knex.raw('gen_random_uuid()'),
        user_id: user.user_id,
        society_id: societyId,
        action: 'CREATE',
        entity_type: EXPENSES.NAME,
        entity_id: String(expense.id),
        old_value: null,
        new_value: JSON.stringify(expense),
        created_at: knex.fn.now(),
      });
    } catch (auditErr) {
      fastify.log.error({ message: 'Audit log write failed', error: auditErr.message, logTrace });
    }

    return expense;
  };
}

module.exports = createExpenseService;
