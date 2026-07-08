const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { MAINTENANCE_HEADS, AUDIT_LOGS } = require('../commons/constants');

function updateMaintenanceHeadService(fastify) {
  return async ({ body, params, logTrace, user }) => {
    requireRole(FINANCE_ROLES.MAINTENANCE_WRITE, user.role);
    fastify.log.info({ message: 'updateMaintenanceHead service', logTrace });

    const knex = await fastify.knex;

    const { findMaintenanceHeadById, updateMaintenanceHeadById } = financialsRepo(fastify);

    const societyId = user.role === 'SUPER_ADMIN' ? null : user.society_id;

    const existing = user.role === 'SUPER_ADMIN'
      ? await knex(MAINTENANCE_HEADS.NAME).where({ [MAINTENANCE_HEADS.COLUMNS.ID]: params.id }).first()
      : await findMaintenanceHeadById.call(knex, { id: params.id, societyId, logTrace });
    if (!existing) throw CustomError.create({ httpCode: 404, message: 'Maintenance head not found', code: 'NOT_FOUND' });

    if (!existing.is_active) {
      throw CustomError.create({ httpCode: 422, message: 'Maintenance head is inactive', code: 'UNPROCESSABLE_ENTITY' });
    }

    const input = { ...body, updated_by: user.user_id, updated_at: new Date() };
    const effectiveSocietyId = existing.society_id;

    const updated = await updateMaintenanceHeadById.call(knex, { id: params.id, societyId: effectiveSocietyId, input, logTrace });

    try {
      await knex(AUDIT_LOGS.NAME).insert({
        id: knex.raw('gen_random_uuid()'),
        user_id: user.user_id,
        society_id: effectiveSocietyId,
        action: 'UPDATE',
        entity_type: MAINTENANCE_HEADS.NAME,
        entity_id: String(existing.id),
        old_value: JSON.stringify(existing),
        new_value: JSON.stringify(body),
        created_at: knex.fn.now(),
      });
    } catch (auditErr) {
      fastify.log.error({ message: 'Audit log write failed', error: auditErr.message, logTrace });
    }

    return updated;

  };
}

module.exports = updateMaintenanceHeadService;
