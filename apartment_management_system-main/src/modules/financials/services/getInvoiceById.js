const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { INVOICES } = require('../commons/constants');

function getInvoiceByIdService(fastify) {
  return async ({ params, logTrace, user }) => {
    // Self-service residents/owners (resident_id on the JWT) are authorized for their
    // own invoice detail regardless of role-string casing ('Owner'/'Resident'/'RESIDENT');
    // the ownership check below still restricts them to their own record. Non-resident
    // callers must hold an admin/accountant finance role.
    if (!user.resident_id) {
      requireRole(FINANCE_ROLES.INVOICE_READ, user.role);
    }
    fastify.log.info({ message: 'getInvoiceById service', logTrace });

    const knex = await fastify.knex;
    const { findInvoiceLineItems } = financialsRepo(fastify);

    let invoice;
    if (user.role === 'SUPER_ADMIN') {
      invoice = await knex(INVOICES.NAME).where({ [INVOICES.COLUMNS.ID]: params.id }).first();
    } else {
      invoice = await knex(INVOICES.NAME)
        .where({ [INVOICES.COLUMNS.ID]: params.id, [INVOICES.COLUMNS.SOCIETY_ID]: user.society_id })
        .first();
    }

    if (!invoice) throw CustomError.create({ httpCode: 404, message: 'Invoice not found', code: 'NOT_FOUND' });

    if (user.resident_id) {
      // Authorize by resident_id presence, not role string (role casing is inconsistent
      // in production). Compare invoice.resident_id to user.resident_id — not user_id,
      // which is never equal to a resident_id and always failed the check.
      let allowed = invoice.resident_id === user.resident_id;

      // OWNER_MONITORS_TENANT: an owner whose unit is rented out may also view the
      // invoice detail for the tenant currently on their unit (mirrors getAllInvoices.js).
      if (!allowed && user.resident_type === 'OWNER' && user.unit_id) {
        const tenant = await knex('residents')
          .select(knex.raw('resident_id::text AS resident_id'))
          .where({ owner_resident_id: user.resident_id, resident_type: 'TENANT', is_active: true })
          .whereNull('deleted_at')
          .first();
        allowed = Boolean(tenant && invoice.resident_id === tenant.resident_id);
      }

      if (!allowed) {
        throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
      }
    }

    const lineItems = await findInvoiceLineItems.call(knex, { invoiceId: invoice.id, logTrace });

    return {
      ...invoice,
      balance_due: Number(invoice.total_amount) - Number(invoice.paid_amount),
      line_items: lineItems,
    };
  };
}

module.exports = getInvoiceByIdService;
