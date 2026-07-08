const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { MAINTENANCE_HEADS, AUDIT_LOGS } = require('../commons/constants');

function createMaintenanceHeadService(fastify) {
  return async ({ body, logTrace, user }) => {
    requireRole(FINANCE_ROLES.MAINTENANCE_WRITE, user.role);
    fastify.log.info({ message: 'createMaintenanceHead service', logTrace });

    const knex = await fastify.knex;
    const societyId = user.society_id;

    const { createMaintenanceHead: repoCreate } = financialsRepo(fastify);

    const duplicate = await knex(MAINTENANCE_HEADS.NAME)
      .where({ society_id: societyId, head_name: body.head_name, is_active: true })
      .first();
    if (duplicate) {
      throw CustomError.create({ httpCode: 409, message: 'Maintenance head already exists', code: 'CONFLICT' });
    }

    const input = {
      society_id: societyId,
      head_name: body.head_name,
      head_type: body.head_type,
      calculation_basis: body.calculation_basis,
      amount: body.amount,
      frequency: body.frequency,
      gst_applicable: body.gst_applicable !== undefined ? body.gst_applicable : false,
      gst_rate: body.gst_rate !== undefined ? body.gst_rate : 0,
      created_by: user.user_id,
    };

    const head = await repoCreate.call(knex, { input, logTrace });

    try {
      await knex(AUDIT_LOGS.NAME).insert({
        id: knex.raw('gen_random_uuid()'),
        user_id: user.user_id,
        society_id: societyId,
        action: 'CREATE',
        entity_type: MAINTENANCE_HEADS.NAME,
        entity_id: String(head.id),
        old_value: null,
        new_value: JSON.stringify(head),
        created_at: knex.fn.now(),
      });
    } catch (auditErr) {
      fastify.log.error({ message: 'Audit log write failed', error: auditErr.message, logTrace });
    }

    return head;
  };
}

module.exports = createMaintenanceHeadService;
