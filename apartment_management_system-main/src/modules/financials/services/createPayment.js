const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { INVOICES, PAYMENTS, AUDIT_LOGS } = require('../commons/constants');

function createPaymentService(fastify) {
  return async ({ body, params, logTrace, user }) => {
    requireRole(FINANCE_ROLES.PAYMENT_CREATE, user.role);
    fastify.log.info({ message: 'createPayment service', logTrace });

    const knex = await fastify.knex;

    const {
      findInvoiceById,
      findPaymentByIdempotencyKey,
      createPayment: repoCreatePayment,
      sumPaidAmountByInvoiceId,
      updateInvoiceById,
    } = financialsRepo(fastify);

    let invoice;
    if (user.role === 'SUPER_ADMIN') {
      invoice = await knex(INVOICES.NAME).where({ [INVOICES.COLUMNS.ID]: params.id }).first();
    } else {
      invoice = await findInvoiceById.call(knex, { id: params.id, societyId: user.society_id, logTrace });
    }
    if (!invoice) throw CustomError.create({ httpCode: 404, message: 'Invoice not found', code: 'NOT_FOUND' });

    const societyId = invoice.society_id;

    if (invoice.status === INVOICES.STATUS.PAID) {
      throw CustomError.create({ httpCode: 422, message: 'Invoice already fully paid', code: 'UNPROCESSABLE_ENTITY' });
    }

    const txResult = await knex.transaction(async trx => {
      const existing = await findPaymentByIdempotencyKey.call(trx, { idempotencyKey: body.idempotency_key, logTrace });
      if (existing) {
        return { payment: existing, isExisting: true };
      }

      const balanceDue = Number(invoice.total_amount) - Number(invoice.paid_amount);
      if (body.amount <= 0) {
        throw CustomError.create({ httpCode: 422, message: 'Payment amount must be greater than zero', code: 'UNPROCESSABLE_ENTITY' });
      }
      if (body.amount > balanceDue) {
        throw CustomError.create({ httpCode: 422, message: 'Payment amount exceeds balance due', code: 'UNPROCESSABLE_ENTITY' });
      }

      const paymentInput = {
        invoice_id: invoice.id,
        society_id: societyId,
        unit_id: invoice.unit_id,
        amount: body.amount,
        payment_mode: body.payment_mode,
        gateway_ref: body.gateway_ref || null,
        idempotency_key: body.idempotency_key,
        status: PAYMENTS.STATUS.SUCCESS,
        created_by: user.user_id,
      };

      const payment = await repoCreatePayment.call(trx, { input: paymentInput, logTrace });

      const newPaidAmount = await sumPaidAmountByInvoiceId.call(trx, { invoiceId: invoice.id, logTrace });
      const newBalanceDue = Number(invoice.total_amount) - newPaidAmount;

      let newStatus;
      if (newBalanceDue === 0) {
        newStatus = INVOICES.STATUS.PAID;
      } else if (newPaidAmount > 0) {
        newStatus = INVOICES.STATUS.PARTIAL;
      }

      await updateInvoiceById.call(trx, {
        id: invoice.id,
        societyId,
        input: {
          paid_amount: newPaidAmount,
          ...(newStatus && { status: newStatus }),
          updated_by: user.user_id,
          updated_at: new Date(),
        },
        logTrace,
      });

      try {
        await trx(AUDIT_LOGS.NAME).insert({
          id: trx.raw('gen_random_uuid()'),
          user_id: user.user_id,
          society_id: societyId,
          action: 'PAYMENT',
          entity_type: PAYMENTS.NAME,
          entity_id: String(payment.id),
          old_value: null,
          new_value: JSON.stringify({ ...payment, invoice_id: invoice.id }),
          created_at: trx.fn.now(),
        });
      } catch (auditErr) {
        fastify.log.error({ message: 'Audit log write failed', error: auditErr.message, logTrace });
      }

      return { payment, isExisting: false };
    });

    return txResult;
  };
}

module.exports = createPaymentService;
