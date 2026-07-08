const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');

function getAllPenaltiesService(fastify) {
  return async ({ query, logTrace, user }) => {
    // Self-service residents/owners (resident_id on the JWT) may read their own penalties
    // regardless of role-string casing; the unit-scoping below restricts them to their
    // own unit. Non-resident callers must hold an admin/accountant finance role.
    if (!user.resident_id) {
      requireRole(FINANCE_ROLES.INVOICE_READ, user.role);
    }
    fastify.log.info({ message: 'getAllPenalties service', logTrace });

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

    const { findAllPenalties } = financialsRepo(fastify);

    const filters = {};
    if (query.unit_id) filters.unit_id = Number(query.unit_id);
    if (query.block_id && !user.resident_id) filters.block_id = Number(query.block_id);
    if (query.status) filters.status = query.status;
    if (query.applied_date_from) filters.applied_date_from = query.applied_date_from;
    if (query.applied_date_to) filters.applied_date_to = query.applied_date_to;

    // Bug fix: unlike getAllInvoices, this endpoint had NO resident/unit scoping at
    // all — a RESIDENT (allowed via FINANCE_ROLES.INVOICE_READ_OWN) could pass
    // ?unit_id=<any other unit in the society> and read that unit's penalty records.
    // Penalties are unit-level (no resident_id column), so force-scope by the
    // caller's own unit_id, ignoring any client-supplied unit_id/block_id.
    if (user.resident_id) {
      filters.unit_id = user.unit_id;
    }

    const result = await findAllPenalties.call(knex, {
      societyId,
      filters,
      page: query.page || 1,
      pageSize: query.pageSize || 10,
      logTrace,
    });

    return { success: true, ...result };
  };
}

module.exports = getAllPenaltiesService;
