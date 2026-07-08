const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');

function getAllInvoicesService(fastify) {
  return async ({ query, logTrace, user }) => {
    // Self-service residents/owners carry resident_id on the JWT and are authorized for
    // own-scoped reads regardless of role-string casing (production stores 'Owner',
    // 'Resident', and 'RESIDENT' — a case-sensitive role check silently 403'd or
    // mis-scoped them). Non-resident callers must still hold an admin/accountant role.
    if (!user.resident_id) {
      requireRole(FINANCE_ROLES.INVOICE_READ, user.role);
    }
    fastify.log.info({ message: 'getAllInvoices service', logTrace });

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

    const { findAllInvoices, updateOverdueInvoices } = financialsRepo(fastify);

    await updateOverdueInvoices.call(knex, { societyId, logTrace });

    const filters = {};
    if (query.unit_id) filters.unit_id = query.unit_id;
    if (query.block_id && !user.resident_id) filters.block_id = query.block_id;
    if (query.status) filters.status = query.status;
    if (query.billing_period) filters.billing_period = query.billing_period;
    if (query.date_from) filters.date_from = query.date_from;
    if (query.date_to) filters.date_to = query.date_to;

    if (user.resident_id) {
      // Scope by resident_id presence, not role string: role is stored with
      // inconsistent casing ('Owner'/'Resident'/'RESIDENT'), so a `role === 'RESIDENT'`
      // check left real residents unscoped (leaking the whole society's invoices).
      filters.resident_id = user.resident_id;

      // OWNER_MONITORS_TENANT (FINANCE_ROLES.INVOICE_READ_OWN_UNIT_AS_OWNER): an owner
      // whose unit is currently rented out may additionally see the invoices raised
      // against the tenant on their unit — read-only, scoped to that one unit.
      if (user.resident_type === 'OWNER' && user.unit_id) {
        const unit = await knex('units')
          .select('occupancy_status')
          .where({ unit_id: user.unit_id })
          .first();

        // Tenant-occupied is stored as 'RENTED' in live data ('TENANT_OCCUPIED' is a
        // legacy value); the rest of the app treats both as tenant-occupied, so accept
        // either — otherwise this owner-monitors-tenant branch never fires.
        if (unit?.occupancy_status === 'TENANT_OCCUPIED' || unit?.occupancy_status === 'RENTED') {
          const tenant = await knex('residents')
            .select(knex.raw('resident_id::text AS resident_id'))
            .where({ owner_resident_id: user.resident_id, resident_type: 'TENANT', is_active: true })
            .whereNull('deleted_at')
            .first();

          if (tenant) {
            filters.resident_id = [user.resident_id, tenant.resident_id];
          }
        }
      }
    } else if (query.resident_id) {
      filters.resident_id = query.resident_id;
    }

    const result = await findAllInvoices.call(knex, {
      societyId,
      filters,
      page: query.page || 1,
      pageSize: query.pageSize || 10,
      logTrace,
    });

    result.data = result.data.map(inv => ({
      ...inv,
      balance_due: Number(inv.total_amount) - Number(inv.paid_amount),
    }));

    // Envelope: {success, data:[...], meta:{pagination}} — additive `success` flag,
    // consistent with the other list endpoints (visitors/residents/complaints).
    return { success: true, ...result };
  };
}

module.exports = getAllInvoicesService;
