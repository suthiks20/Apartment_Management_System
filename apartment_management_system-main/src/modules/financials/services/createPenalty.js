const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { PENALTIES, AUDIT_LOGS } = require('../commons/constants');

function createPenaltyService(fastify) {
  return async ({ body, logTrace, user }) => {
    requireRole(FINANCE_ROLES.INVOICE_CREATE, user.role);
    fastify.log.info({ message: 'createPenalty service', logTrace });

    const knex = await fastify.knex;
    const societyId = user.role === 'SUPER_ADMIN' ? Number(body.society_id) : user.society_id;

    const unit = await knex('units').where({ unit_id: body.unit_id, society_id: societyId }).first();
    if (!unit) {
      throw CustomError.create({ httpCode: 404, message: 'Unit not found', code: 'NOT_FOUND' });
    }

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw CustomError.create({ httpCode: 400, message: 'Amount must be greater than 0', code: 'BAD_REQUEST' });
    }

    const input = {
      society_id: societyId,
      unit_id: body.unit_id,
      applied_date: body.applied_date,
      reason: body.reason,
      amount,
      status: body.status || PENALTIES.STATUS.OVERDUE,
      created_by: user.user_id,
    };

    const { createPenalty: repoCreatePenalty } = financialsRepo(fastify);
    const penalty = await repoCreatePenalty.call(knex, { input, logTrace });

    try {
      await knex(AUDIT_LOGS.NAME).insert({
        id: knex.raw('gen_random_uuid()'),
        user_id: user.user_id,
        society_id: societyId,
        action: 'CREATE',
        entity_type: PENALTIES.NAME,
        entity_id: String(penalty.id),
        old_value: null,
        new_value: JSON.stringify(penalty),
        created_at: knex.fn.now(),
      });
    } catch (auditErr) {
      fastify.log.error({ message: 'Audit log write failed', error: auditErr.message, logTrace });
    }

    return penalty;
  };
}

module.exports = createPenaltyService;
