const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { INVOICES } = require('../commons/constants');

function getPaymentsByInvoiceService(fastify) {
  return async ({ params, logTrace, user }) => {
    requireRole(FINANCE_ROLES.PAYMENT_READ, user.role);
    fastify.log.info({ message: 'getPaymentsByInvoice service', logTrace });

    const knex = await fastify.knex;
    const { findInvoiceById, findPaymentsByInvoiceId } = financialsRepo(fastify);

    let invoice;
    if (user.role === 'SUPER_ADMIN') {
      invoice = await knex(INVOICES.NAME).where({ [INVOICES.COLUMNS.ID]: params.id }).first();
    } else {
      invoice = await findInvoiceById.call(knex, { id: params.id, societyId: user.society_id, logTrace });
    }
    if (!invoice) throw CustomError.create({ httpCode: 404, message: 'Invoice not found', code: 'NOT_FOUND' });

    const payments = await findPaymentsByInvoiceId.call(knex, {
      invoiceId: invoice.id,
      societyId: invoice.society_id,
      logTrace,
    });

    return {
      invoice: {
        id: invoice.id,
        invoice_number: invoice.invoice_number,
        total_amount: Number(invoice.total_amount),
        paid_amount: Number(invoice.paid_amount),
        balance_due: Number(invoice.total_amount) - Number(invoice.paid_amount),
        status: invoice.status,
      },
      payments,
    };
  };
}

module.exports = getPaymentsByInvoiceService;
