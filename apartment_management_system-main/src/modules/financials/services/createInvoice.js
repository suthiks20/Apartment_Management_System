const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { MAINTENANCE_HEADS, INVOICES, INVOICE_LINE_ITEMS, AUDIT_LOGS } = require('../commons/constants');

function createInvoiceService(fastify) {
  return async ({ body, query, logTrace, user }) => {
    requireRole(FINANCE_ROLES.INVOICE_CREATE, user.role);
    fastify.log.info({ message: 'createInvoice service', logTrace });

    const knex = await fastify.knex;

    let societyId;
    if (user.role === 'SUPER_ADMIN') {
      if (!query || !query.society_id) {
        throw CustomError.create({ httpCode: 422, message: 'society_id is required for SUPER_ADMIN', code: 'UNPROCESSABLE_ENTITY' });
      }
      societyId = Number(query.society_id);
    } else {
      societyId = user.society_id;
    }

    if (new Date(body.due_date) < new Date(body.invoice_date)) {
      throw CustomError.create({ httpCode: 400, message: 'due_date must be on or after invoice_date', code: 'BAD_REQUEST' });
    }

    const unit = await knex('units').where({ unit_id: body.unit_id, society_id: societyId }).first();
    if (!unit) throw CustomError.create({ httpCode: 404, message: 'Unit not found', code: 'NOT_FOUND' });

    const resident = await knex('residents').where({ resident_id: body.resident_id, society_id: societyId }).first();
    if (!resident) throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });

    const duplicateInvoice = await knex(INVOICES.NAME)
      .where({ unit_id: body.unit_id, billing_period: body.billing_period, is_active: true })
      .first();
    if (duplicateInvoice) {
      throw CustomError.create({ httpCode: 409, message: 'Invoice already exists for this unit and billing period', code: 'CONFLICT' });
    }

    const headIds = body.line_items.map(item => item.maintenance_head_id);
    const maintenanceHeads = await knex(MAINTENANCE_HEADS.NAME)
      .whereIn(MAINTENANCE_HEADS.COLUMNS.ID, headIds)
      .where({ [MAINTENANCE_HEADS.COLUMNS.SOCIETY_ID]: societyId });

    if (maintenanceHeads.length !== headIds.length) {
      throw CustomError.create({ httpCode: 404, message: 'Maintenance head not found or does not belong to this society', code: 'NOT_FOUND' });
    }

    const headsMap = {};
    maintenanceHeads.forEach(h => { headsMap[h.id] = h; });

    const lineItems = body.line_items.map(item => {
      const head = headsMap[item.maintenance_head_id];
      let amount;
      if (head.calculation_basis === MAINTENANCE_HEADS.CALCULATION_BASIS.PER_SQFT) {
        amount = Number(head.amount) * Number(unit.carpet_area || 0);
      } else {
        amount = item.quantity * item.rate;
      }
      const gst_amount = head.gst_applicable ? Math.round(amount * (item.gst_rate / 100) * 100) / 100 : 0;
      return {
        maintenance_head_id: item.maintenance_head_id,
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        amount: Math.round(amount * 100) / 100,
        gst_rate: item.gst_rate,
        gst_amount,
      };
    });

    const subtotal = lineItems.reduce((s, i) => s + Number(i.amount), 0);
    const gstTotal = lineItems.reduce((s, i) => s + Number(i.gst_amount), 0);
    const penaltyAmount = Number(body.penalty_amount || 0);
    const totalAmount = Math.round((subtotal + gstTotal + penaltyAmount) * 100) / 100;

    const year = new Date(body.invoice_date).getFullYear();

    const {
      createInvoice: repoCreateInvoice,
      createInvoiceLineItems,
      countInvoicesByYear,
    } = financialsRepo(fastify);

    const result = await knex.transaction(async trx => {
      const lockKey = parseInt(`${societyId}${year}`, 10) % 2147483647;
      await trx.raw('SELECT pg_advisory_xact_lock(?)', [lockKey]);

      const latestInvoice = await trx(INVOICES.NAME)
  .whereRaw('EXTRACT(YEAR FROM invoice_date) = ?', [year])
  .orderBy('created_at', 'desc')
  .first();

let nextNumber = 1;

if (latestInvoice?.invoice_number) {
  const parts = latestInvoice.invoice_number.split('/');
  const lastSeq = parseInt(parts[2] || '0', 10);

  if (!Number.isNaN(lastSeq)) {
    nextNumber = lastSeq + 1;
  }
}

const invoice_number =
  `INV/${year}/${String(nextNumber).padStart(4, '0')}`;

console.log('NEW INVOICE NUMBER', invoice_number);

      const invoiceInput = {
        society_id: societyId,
        unit_id: body.unit_id,
        resident_id: body.resident_id,
        invoice_number,
        billing_period: body.billing_period,
        invoice_date: body.invoice_date,
        due_date: body.due_date,
        subtotal: Math.round(subtotal * 100) / 100,
        gst_amount: Math.round(gstTotal * 100) / 100,
        penalty_amount: penaltyAmount,
        total_amount: totalAmount,
        paid_amount: 0,
        status: INVOICES.STATUS.PENDING,
        created_by: user.user_id,
      };

      const invoice = await repoCreateInvoice.call(trx, { input: invoiceInput, logTrace });

      const lineItemsInput = lineItems.map(item => ({
        invoice_id: invoice.id,
        ...item,
        created_by: user.user_id,
      }));

      const createdLineItems = await createInvoiceLineItems.call(trx, { items: lineItemsInput, logTrace });

      try {
        await trx(AUDIT_LOGS.NAME).insert({
          id: trx.raw('gen_random_uuid()'),
          user_id: user.user_id,
          society_id: societyId,
          action: 'CREATE',
          entity_type: INVOICES.NAME,
          entity_id: String(invoice.id),
          old_value: null,
          new_value: JSON.stringify(invoice),
          created_at: trx.fn.now(),
        });
      } catch (auditErr) {
        fastify.log.error({ message: 'Audit log write failed', error: auditErr.message, logTrace });
      }

      return {
        ...invoice,
        balance_due: totalAmount,
        line_items: createdLineItems,
      };
    });

    return result;
  };
}

module.exports = createInvoiceService;
