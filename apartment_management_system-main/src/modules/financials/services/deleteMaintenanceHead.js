const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { MAINTENANCE_HEADS } = require('../commons/constants');

function deleteMaintenanceHeadService(fastify) {
  return async ({ params, logTrace, user }) => {
    requireRole(FINANCE_ROLES.MAINTENANCE_WRITE, user.role);
    fastify.log.info({ message: 'deleteMaintenanceHead service', logTrace });

    const knex = await fastify.knex;
    const { updateMaintenanceHeadById } = financialsRepo(fastify);

    let existing;
    if (user.role === 'SUPER_ADMIN') {
      existing = await knex(MAINTENANCE_HEADS.NAME).where({ [MAINTENANCE_HEADS.COLUMNS.ID]: params.id }).first();
    } else {
      existing = await knex(MAINTENANCE_HEADS.NAME)
        .where({ [MAINTENANCE_HEADS.COLUMNS.ID]: params.id, [MAINTENANCE_HEADS.COLUMNS.SOCIETY_ID]: user.society_id })
        .first();
    }
    if (!existing) throw CustomError.create({ httpCode: 404, message: 'Maintenance head not found', code: 'NOT_FOUND' });

    if (!existing.is_active) {
      throw CustomError.create({ httpCode: 422, message: 'Maintenance head is already inactive', code: 'UNPROCESSABLE_ENTITY' });
    }

    const input = { is_active: false, deleted_at: new Date(), updated_by: user.user_id, updated_at: new Date() };

    return updateMaintenanceHeadById.call(knex, { id: params.id, societyId: existing.society_id, input, logTrace });
  };
}

module.exports = deleteMaintenanceHeadService;
