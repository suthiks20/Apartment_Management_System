const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { EXPENSES, AUDIT_LOGS } = require('../commons/constants');

function approveExpenseService(fastify) {
  return async ({ body, params, logTrace, user }) => {
    requireRole(FINANCE_ROLES.EXPENSE_APPROVE, user.role);
    fastify.log.info({ message: 'approveExpense service', logTrace });

    const knex = await fastify.knex;
    const { updateExpenseById } = financialsRepo(fastify);

    let expense;
    if (user.role === 'SUPER_ADMIN') {
      expense = await knex(EXPENSES.NAME).where({ [EXPENSES.COLUMNS.ID]: params.id }).first();
    } else {
      expense = await knex(EXPENSES.NAME)
        .where({ [EXPENSES.COLUMNS.ID]: params.id, [EXPENSES.COLUMNS.SOCIETY_ID]: user.society_id })
        .first();
    }
    if (!expense) throw CustomError.create({ httpCode: 404, message: 'Expense not found', code: 'NOT_FOUND' });

    if (expense.status !== EXPENSES.STATUS.PENDING) {
      throw CustomError.create({ httpCode: 422, message: 'Only PENDING expenses can be approved or rejected', code: 'UNPROCESSABLE_ENTITY' });
    }

    if (!['APPROVED', 'REJECTED'].includes(body.action)) {
      throw CustomError.create({ httpCode: 400, message: 'action must be APPROVED or REJECTED', code: 'BAD_REQUEST' });
    }

    if (body.action === 'REJECTED' && (!body.rejection_reason || !body.rejection_reason.trim())) {
      throw CustomError.create({ httpCode: 422, message: 'Rejection reason is required when rejecting an expense', code: 'UNPROCESSABLE_ENTITY' });
    }

    const input = {
      status: body.action,
      approved_by: user.user_id,
      rejection_reason: body.rejection_reason || null,
      updated_by: user.user_id,
      updated_at: new Date(),
    };

    const updated = await updateExpenseById.call(knex, { id: params.id, societyId: expense.society_id, input, logTrace });

    const auditAction = body.action === 'APPROVED' ? 'APPROVE' : 'REJECT';
    try {
      await knex(AUDIT_LOGS.NAME).insert({
        id: knex.raw('gen_random_uuid()'),
        user_id: user.user_id,
        society_id: expense.society_id,
        action: auditAction,
        entity_type: EXPENSES.NAME,
        entity_id: String(expense.id),
        old_value: JSON.stringify({ status: EXPENSES.STATUS.PENDING }),
        new_value: JSON.stringify({ status: body.action, approved_by: user.user_id, rejection_reason: body.rejection_reason || null }),
        created_at: knex.fn.now(),
      });
    } catch (auditErr) {
      fastify.log.error({ message: 'Audit log write failed', error: auditErr.message, logTrace });
    }

    return updated;
  };
}

module.exports = approveExpenseService;
