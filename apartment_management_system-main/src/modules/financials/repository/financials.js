const { logQuery } = require('../../../app/commons/helpers');
const {
  MAINTENANCE_HEADS,
  INVOICES,
  PENALTIES,
  INVOICE_LINE_ITEMS,
  PAYMENTS,
  EXPENSE_CATEGORIES,
  EXPENSES,
} = require('../commons/constants');

function financialsRepo(fastify) {
  // ── Maintenance Heads ──────────────────────────────────────────────────────

  async function createMaintenanceHead({ input, logTrace }) {
    const knex = this;
    const query = knex(MAINTENANCE_HEADS.NAME).insert(input).returning('*');
    logQuery({ logger: fastify.log, query, context: 'Create Maintenance Head', logTrace });
    const response = await query;
    return response[0];
  }

  async function findAllMaintenanceHeads({ societyId, filters = {}, page, pageSize, logTrace }) {
    const knex = this;
    const query = knex(MAINTENANCE_HEADS.NAME)
      .select('id', 'society_id', 'head_name', 'head_type', 'calculation_basis', 'amount',
        'gst_applicable', 'gst_rate', 'frequency', 'is_active', 'created_at', 'updated_at')
      .where({ [MAINTENANCE_HEADS.COLUMNS.SOCIETY_ID]: societyId, [MAINTENANCE_HEADS.COLUMNS.IS_ACTIVE]: true })
      .modify(q => {
        if (filters.head_type) q.where({ [MAINTENANCE_HEADS.COLUMNS.HEAD_TYPE]: filters.head_type });
        if (filters.frequency) q.where({ [MAINTENANCE_HEADS.COLUMNS.FREQUENCY]: filters.frequency });
      })
      .orderBy(MAINTENANCE_HEADS.COLUMNS.CREATED_AT, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find All Maintenance Heads', logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findMaintenanceHeadById({ id, societyId, logTrace }) {
    const knex = this;
    const query = knex(MAINTENANCE_HEADS.NAME)
      .where({ [MAINTENANCE_HEADS.COLUMNS.ID]: id, [MAINTENANCE_HEADS.COLUMNS.SOCIETY_ID]: societyId })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Maintenance Head By Id', logTrace });
    return query;
  }

  async function updateMaintenanceHeadById({ id, societyId, input, logTrace }) {
    const knex = this;
    const query = knex(MAINTENANCE_HEADS.NAME)
      .where({ [MAINTENANCE_HEADS.COLUMNS.ID]: id, [MAINTENANCE_HEADS.COLUMNS.SOCIETY_ID]: societyId })
      .update(input)
      .returning('*');
    logQuery({ logger: fastify.log, query, context: 'Update Maintenance Head', logTrace });
    const response = await query;
    return response[0];
  }

  // ── Invoices ───────────────────────────────────────────────────────────────

  async function createInvoice({ input, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME).insert(input).returning('*');
    logQuery({ logger: fastify.log, query, context: 'Create Invoice', logTrace });
    const response = await query;
    return response[0];
  }

  async function createInvoiceLineItems({ items, logTrace }) {
    const knex = this;
    const query = knex(INVOICE_LINE_ITEMS.NAME).insert(items).returning('*');
    logQuery({ logger: fastify.log, query, context: 'Create Invoice Line Items', logTrace });
    return query;
  }

  async function countInvoicesByYear({ year, societyId, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.SOCIETY_ID]: societyId })
      .whereRaw('EXTRACT(YEAR FROM invoice_date) = ?', [year])
      .count('* as total')
      .first();
    logQuery({ logger: fastify.log, query, context: 'Count Invoices By Year', logTrace });
    const result = await query;
    return Number(result.total);
  }

  async function findAllInvoices({ societyId, filters = {}, page, pageSize, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .leftJoin('residents', `${INVOICES.NAME}.${INVOICES.COLUMNS.RESIDENT_ID}`, 'residents.resident_id')
      .leftJoin('units', `${INVOICES.NAME}.${INVOICES.COLUMNS.UNIT_ID}`, 'units.unit_id')
      .select(
        `${INVOICES.NAME}.id`, `${INVOICES.NAME}.society_id`, `${INVOICES.NAME}.unit_id`,
        `${INVOICES.NAME}.resident_id`, `${INVOICES.NAME}.invoice_number`, `${INVOICES.NAME}.billing_period`,
        `${INVOICES.NAME}.invoice_date`, `${INVOICES.NAME}.due_date`, `${INVOICES.NAME}.subtotal`,
        `${INVOICES.NAME}.gst_amount`, `${INVOICES.NAME}.penalty_amount`, `${INVOICES.NAME}.total_amount`,
        `${INVOICES.NAME}.paid_amount`, `${INVOICES.NAME}.status`,
        `${INVOICES.NAME}.created_at`, `${INVOICES.NAME}.updated_at`,
        knex.raw('residents.full_name as resident_name'),
        knex.raw('units.unit_number')
      )
      .where({ [`${INVOICES.NAME}.${INVOICES.COLUMNS.SOCIETY_ID}`]: societyId, [`${INVOICES.NAME}.${INVOICES.COLUMNS.IS_ACTIVE}`]: true })
      .modify(q => {
        if (filters.unit_id) q.where({ [`${INVOICES.NAME}.${INVOICES.COLUMNS.UNIT_ID}`]: filters.unit_id });
        if (filters.block_id) q.where('units.block_id', filters.block_id);
        if (filters.resident_id) {
          if (Array.isArray(filters.resident_id)) {
            q.whereIn(`${INVOICES.NAME}.${INVOICES.COLUMNS.RESIDENT_ID}`, filters.resident_id);
          } else {
            q.where({ [`${INVOICES.NAME}.${INVOICES.COLUMNS.RESIDENT_ID}`]: filters.resident_id });
          }
        }
        if (filters.status) q.where({ [`${INVOICES.NAME}.${INVOICES.COLUMNS.STATUS}`]: filters.status });
        if (filters.billing_period) q.where({ [`${INVOICES.NAME}.${INVOICES.COLUMNS.BILLING_PERIOD}`]: filters.billing_period });
        if (filters.date_from) q.where(`${INVOICES.NAME}.${INVOICES.COLUMNS.INVOICE_DATE}`, '>=', filters.date_from);
        if (filters.date_to) q.where(`${INVOICES.NAME}.${INVOICES.COLUMNS.INVOICE_DATE}`, '<=', filters.date_to);
      })
      .orderBy(`${INVOICES.NAME}.${INVOICES.COLUMNS.CREATED_AT}`, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find All Invoices', logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findInvoiceById({ id, societyId, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.ID]: id, [INVOICES.COLUMNS.SOCIETY_ID]: societyId })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Invoice By Id', logTrace });
    return query;
  }

  async function findInvoiceLineItems({ invoiceId, logTrace }) {
    const knex = this;
    const query = knex(INVOICE_LINE_ITEMS.NAME)
      .where({ [INVOICE_LINE_ITEMS.COLUMNS.INVOICE_ID]: invoiceId })
      .orderBy(INVOICE_LINE_ITEMS.COLUMNS.CREATED_AT, 'asc');
    logQuery({ logger: fastify.log, query, context: 'Find Invoice Line Items', logTrace });
    return query;
  }

  async function updateInvoiceById({ id, societyId, input, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.ID]: id, [INVOICES.COLUMNS.SOCIETY_ID]: societyId })
      .update(input)
      .returning('*');
    logQuery({ logger: fastify.log, query, context: 'Update Invoice', logTrace });
    const response = await query;
    return response[0];
  }

  async function updateOverdueInvoices({ societyId, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.SOCIETY_ID]: societyId })
      .whereIn(INVOICES.COLUMNS.STATUS, [INVOICES.STATUS.PENDING, INVOICES.STATUS.PARTIAL])
      .where(INVOICES.COLUMNS.DUE_DATE, '<', knex.fn.now())
      .update({ [INVOICES.COLUMNS.STATUS]: INVOICES.STATUS.OVERDUE, [INVOICES.COLUMNS.UPDATED_AT]: knex.fn.now() });
    logQuery({ logger: fastify.log, query, context: 'Update Overdue Invoices', logTrace });
    return query;
  }

  // ── Penalties ─────────────────────────────────────────────────────────────

  async function createPenalty({ input, logTrace }) {
    const knex = this;
    const query = knex(PENALTIES.NAME).insert(input).returning('*');
    logQuery({ logger: fastify.log, query, context: 'Create Penalty', logTrace });
    const response = await query;
    return response[0];
  }

  async function findAllPenalties({ societyId, filters = {}, page, pageSize, logTrace }) {
    const knex = this;
    const query = knex(PENALTIES.NAME)
      .leftJoin('units', `${PENALTIES.NAME}.${PENALTIES.COLUMNS.UNIT_ID}`, 'units.unit_id')
      .select(
        `${PENALTIES.NAME}.id`, `${PENALTIES.NAME}.society_id`, `${PENALTIES.NAME}.unit_id`,
        `${PENALTIES.NAME}.applied_date`, `${PENALTIES.NAME}.reason`, `${PENALTIES.NAME}.amount`,
        `${PENALTIES.NAME}.status`, `${PENALTIES.NAME}.created_at`, `${PENALTIES.NAME}.updated_at`,
        knex.raw('units.unit_number')
      )
      .where({ [`${PENALTIES.NAME}.${PENALTIES.COLUMNS.SOCIETY_ID}`]: societyId, [`${PENALTIES.NAME}.${PENALTIES.COLUMNS.IS_ACTIVE}`]: true })
      .modify(q => {
        if (filters.status) q.where({ [`${PENALTIES.NAME}.${PENALTIES.COLUMNS.STATUS}`]: filters.status });
        if (filters.unit_id) q.where({ [`${PENALTIES.NAME}.${PENALTIES.COLUMNS.UNIT_ID}`]: filters.unit_id });
        if (filters.block_id) q.where('units.block_id', filters.block_id);
        if (filters.applied_date_from) q.where(`${PENALTIES.NAME}.${PENALTIES.COLUMNS.APPLIED_DATE}`, '>=', filters.applied_date_from);
        if (filters.applied_date_to) q.where(`${PENALTIES.NAME}.${PENALTIES.COLUMNS.APPLIED_DATE}`, '<=', filters.applied_date_to);
      })
      .orderBy(`${PENALTIES.NAME}.${PENALTIES.COLUMNS.APPLIED_DATE}`, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find All Penalties', logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  // ── Payments ───────────────────────────────────────────────────────────────

  async function findPaymentByIdempotencyKey({ idempotencyKey, logTrace }) {
    const knex = this;
    const query = knex(PAYMENTS.NAME)
      .where({ [PAYMENTS.COLUMNS.IDEMPOTENCY_KEY]: idempotencyKey })
      .forUpdate()
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Payment By Idempotency Key', logTrace });
    return query;
  }

  async function createPayment({ input, logTrace }) {
    const knex = this;
    const query = knex(PAYMENTS.NAME).insert(input).returning('*');
    logQuery({ logger: fastify.log, query, context: 'Create Payment', logTrace });
    const response = await query;
    return response[0];
  }

  async function findPaymentsByInvoiceId({ invoiceId, societyId, logTrace }) {
    const knex = this;
    const query = knex(PAYMENTS.NAME)
      .where({ [PAYMENTS.COLUMNS.INVOICE_ID]: invoiceId, [PAYMENTS.COLUMNS.SOCIETY_ID]: societyId })
      .orderBy(PAYMENTS.COLUMNS.PAYMENT_DATE, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find Payments By Invoice Id', logTrace });
    return query;
  }

  async function findAllPayments({ societyId, filters = {}, page, pageSize, logTrace }) {
    const knex = this;
    const query = knex(PAYMENTS.NAME)
      .leftJoin('invoices', `${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.INVOICE_ID}`, 'invoices.id')
      .leftJoin('residents', 'invoices.resident_id', 'residents.resident_id')
      .leftJoin('units', `${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.UNIT_ID}`, 'units.unit_id')
      .select(
        `${PAYMENTS.NAME}.id`, `${PAYMENTS.NAME}.invoice_id`, `${PAYMENTS.NAME}.society_id`,
        `${PAYMENTS.NAME}.unit_id`, `${PAYMENTS.NAME}.payment_date`, `${PAYMENTS.NAME}.amount`,
        `${PAYMENTS.NAME}.payment_mode`, `${PAYMENTS.NAME}.gateway_ref`, `${PAYMENTS.NAME}.status`,
        `${PAYMENTS.NAME}.receipt_url`, `${PAYMENTS.NAME}.created_at`, `${PAYMENTS.NAME}.updated_at`,
        knex.raw('residents.full_name as resident_name'),
        knex.raw('units.unit_number'),
        knex.raw('invoices.invoice_number as invoice_number')
      )
      .where({ [`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.SOCIETY_ID}`]: societyId, [`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.IS_ACTIVE}`]: true })
      .modify(q => {
        if (filters.unit_id) q.where({ [`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.UNIT_ID}`]: filters.unit_id });
        if (filters.block_id) q.where('units.block_id', filters.block_id);
        if (filters.resident_id) q.where({ 'invoices.resident_id': filters.resident_id });
        if (filters.payment_mode) q.where({ [`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.PAYMENT_MODE}`]: filters.payment_mode });
        if (filters.status) q.where({ [`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.STATUS}`]: filters.status });
        if (filters.date_from) q.where(`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.PAYMENT_DATE}`, '>=', filters.date_from);
        if (filters.date_to) q.where(`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.PAYMENT_DATE}`, '<=', filters.date_to);
      })
      .orderBy(`${PAYMENTS.NAME}.${PAYMENTS.COLUMNS.PAYMENT_DATE}`, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find All Payments', logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function sumPaidAmountByInvoiceId({ invoiceId, logTrace }) {
    const knex = this;
    const query = knex(PAYMENTS.NAME)
      .where({ [PAYMENTS.COLUMNS.INVOICE_ID]: invoiceId, [PAYMENTS.COLUMNS.STATUS]: PAYMENTS.STATUS.SUCCESS })
      .sum(`${PAYMENTS.COLUMNS.AMOUNT} as total`)
      .first();
    logQuery({ logger: fastify.log, query, context: 'Sum Paid Amount By Invoice Id', logTrace });
    const result = await query;
    return Number(result?.total || 0);
  }

  // ── Expense Categories ─────────────────────────────────────────────────────

  async function createExpenseCategory({ input, logTrace }) {
    const knex = this;
    const query = knex(EXPENSE_CATEGORIES.NAME).insert(input).returning('*');
    logQuery({ logger: fastify.log, query, context: 'Create Expense Category', logTrace });
    const response = await query;
    return response[0];
  }

  async function findAllExpenseCategories({ societyId, page, pageSize, logTrace }) {
    const knex = this;
    const query = knex(EXPENSE_CATEGORIES.NAME)
      .select('id', 'society_id', 'category_name', 'is_active', 'created_at', 'updated_at')
      .where({ [EXPENSE_CATEGORIES.COLUMNS.SOCIETY_ID]: societyId, [EXPENSE_CATEGORIES.COLUMNS.IS_ACTIVE]: true })
      .orderBy(EXPENSE_CATEGORIES.COLUMNS.CREATED_AT, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find All Expense Categories', logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findExpenseCategoryById({ id, societyId, logTrace }) {
    const knex = this;
    const query = knex(EXPENSE_CATEGORIES.NAME)
      .where({ [EXPENSE_CATEGORIES.COLUMNS.ID]: id, [EXPENSE_CATEGORIES.COLUMNS.SOCIETY_ID]: societyId })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Expense Category By Id', logTrace });
    return query;
  }

  async function countExpensesByCategoryId({ categoryId, logTrace }) {
    const knex = this;
    const query = knex(EXPENSES.NAME)
      .where({ [EXPENSES.COLUMNS.CATEGORY_ID]: categoryId, [EXPENSES.COLUMNS.IS_ACTIVE]: true })
      .count('* as total')
      .first();
    logQuery({ logger: fastify.log, query, context: 'Count Expenses By Category Id', logTrace });
    const result = await query;
    return Number(result.total);
  }

  // ── Expenses ───────────────────────────────────────────────────────────────

  async function createExpense({ input, logTrace }) {
    const knex = this;
    const query = knex(EXPENSES.NAME).insert(input).returning('*');
    logQuery({ logger: fastify.log, query, context: 'Create Expense', logTrace });
    const response = await query;
    return response[0];
  }

  async function findAllExpenses({ societyId, filters = {}, page, pageSize, logTrace }) {
    const knex = this;
    const query = knex(EXPENSES.NAME)
      .leftJoin(
        EXPENSE_CATEGORIES.NAME,
        `${EXPENSES.NAME}.${EXPENSES.COLUMNS.CATEGORY_ID}`,
        `${EXPENSE_CATEGORIES.NAME}.${EXPENSE_CATEGORIES.COLUMNS.ID}`
      )
      .select(
        `${EXPENSES.NAME}.id`, `${EXPENSES.NAME}.society_id`, `${EXPENSES.NAME}.category_id`,
        `${EXPENSES.NAME}.vendor_id`, `${EXPENSES.NAME}.expense_date`, `${EXPENSES.NAME}.description`,
        `${EXPENSES.NAME}.amount`, `${EXPENSES.NAME}.gst_amount`, `${EXPENSES.NAME}.bill_url`,
        `${EXPENSES.NAME}.approved_by`, `${EXPENSES.NAME}.rejection_reason`, `${EXPENSES.NAME}.status`,
        `${EXPENSES.NAME}.created_at`, `${EXPENSES.NAME}.updated_at`,
        knex.raw(`${EXPENSE_CATEGORIES.NAME}.${EXPENSE_CATEGORIES.COLUMNS.CATEGORY_NAME} as category`)
      )
      .where({ [`${EXPENSES.NAME}.${EXPENSES.COLUMNS.SOCIETY_ID}`]: societyId, [`${EXPENSES.NAME}.${EXPENSES.COLUMNS.IS_ACTIVE}`]: true })
      .modify(q => {
        if (filters.status) q.where({ [`${EXPENSES.NAME}.${EXPENSES.COLUMNS.STATUS}`]: filters.status });
        if (filters.category_id) q.where({ [`${EXPENSES.NAME}.${EXPENSES.COLUMNS.CATEGORY_ID}`]: filters.category_id });
        if (filters.date_from) q.where(`${EXPENSES.NAME}.${EXPENSES.COLUMNS.EXPENSE_DATE}`, '>=', filters.date_from);
        if (filters.date_to) q.where(`${EXPENSES.NAME}.${EXPENSES.COLUMNS.EXPENSE_DATE}`, '<=', filters.date_to);
      })
      .orderBy(`${EXPENSES.NAME}.${EXPENSES.COLUMNS.CREATED_AT}`, 'desc');
    logQuery({ logger: fastify.log, query, context: 'Find All Expenses', logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findExpenseById({ id, societyId, logTrace }) {
    const knex = this;
    const query = knex(EXPENSES.NAME)
      .where({ [EXPENSES.COLUMNS.ID]: id, [EXPENSES.COLUMNS.SOCIETY_ID]: societyId })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Expense By Id', logTrace });
    return query;
  }

  async function updateExpenseById({ id, societyId, input, logTrace }) {
    const knex = this;
    const query = knex(EXPENSES.NAME)
      .where({ [EXPENSES.COLUMNS.ID]: id, [EXPENSES.COLUMNS.SOCIETY_ID]: societyId })
      .update(input)
      .returning('*');
    logQuery({ logger: fastify.log, query, context: 'Update Expense', logTrace });
    const response = await query;
    return response[0];
  }

  // ── Dashboard Aggregates ───────────────────────────────────────────────────

  async function sumInvoicesByStatus({ societyId, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.SOCIETY_ID]: societyId, [INVOICES.COLUMNS.IS_ACTIVE]: true })
      .select(INVOICES.COLUMNS.STATUS)
      .sum(`${INVOICES.COLUMNS.TOTAL_AMOUNT} as total_amount`)
      .sum(`${INVOICES.COLUMNS.PAID_AMOUNT} as paid_amount`)
      .groupBy(INVOICES.COLUMNS.STATUS);
    logQuery({ logger: fastify.log, query, context: 'Sum Invoices By Status', logTrace });
    return query;
  }

  async function countInvoicesByStatus({ societyId, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.SOCIETY_ID]: societyId, [INVOICES.COLUMNS.IS_ACTIVE]: true })
      .select(INVOICES.COLUMNS.STATUS)
      .count('* as count')
      .groupBy(INVOICES.COLUMNS.STATUS);
    logQuery({ logger: fastify.log, query, context: 'Count Invoices By Status', logTrace });
    return query;
  }

  async function sumExpensesByStatus({ societyId, logTrace }) {
    const knex = this;
    const query = knex(EXPENSES.NAME)
      .where({ [EXPENSES.COLUMNS.SOCIETY_ID]: societyId, [EXPENSES.COLUMNS.IS_ACTIVE]: true })
      .select(EXPENSES.COLUMNS.STATUS)
      .sum(`${EXPENSES.COLUMNS.AMOUNT} as total_amount`)
      .count('* as count')
      .groupBy(EXPENSES.COLUMNS.STATUS);
    logQuery({ logger: fastify.log, query, context: 'Sum Expenses By Status', logTrace });
    return query;
  }

  async function sumPaymentsThisMonth({ societyId, logTrace }) {
    const knex = this;
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const query = knex(PAYMENTS.NAME)
      .where({ [PAYMENTS.COLUMNS.SOCIETY_ID]: societyId, [PAYMENTS.COLUMNS.STATUS]: PAYMENTS.STATUS.SUCCESS })
      .where(PAYMENTS.COLUMNS.PAYMENT_DATE, '>=', firstDayOfMonth)
      .sum(`${PAYMENTS.COLUMNS.AMOUNT} as total`)
      .first();
    logQuery({ logger: fastify.log, query, context: 'Sum Payments This Month', logTrace });
    const result = await query;
    return Number(result?.total || 0);
  }

  async function countDistinctVendors({ societyId, logTrace }) {
    const knex = this;
    const query = knex(EXPENSES.NAME)
      .where({ [EXPENSES.COLUMNS.SOCIETY_ID]: societyId, [EXPENSES.COLUMNS.IS_ACTIVE]: true })
      .whereNotNull(EXPENSES.COLUMNS.VENDOR_ID)
      .countDistinct(`${EXPENSES.COLUMNS.VENDOR_ID} as count`)
      .first();
    logQuery({ logger: fastify.log, query, context: 'Count Distinct Vendors', logTrace });
    const result = await query;
    return Number(result?.count ?? 0);
  }

  async function sumInvoicesByMonth({ societyId, months = 6, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.SOCIETY_ID]: societyId, [INVOICES.COLUMNS.IS_ACTIVE]: true })
      .whereRaw(`${INVOICES.COLUMNS.INVOICE_DATE} >= date_trunc('month', CURRENT_DATE) - (? * interval '1 month')`, [months - 1])
      .select(knex.raw(`to_char(date_trunc('month', ${INVOICES.COLUMNS.INVOICE_DATE}), 'YYYY-MM') as month`))
      .sum(`${INVOICES.COLUMNS.TOTAL_AMOUNT} as revenue`)
      .sum(`${INVOICES.COLUMNS.PAID_AMOUNT} as collection`)
      .groupByRaw(`date_trunc('month', ${INVOICES.COLUMNS.INVOICE_DATE})`)
      .orderByRaw(`date_trunc('month', ${INVOICES.COLUMNS.INVOICE_DATE})`);
    logQuery({ logger: fastify.log, query, context: 'Sum Invoices By Month', logTrace });
    return query;
  }

  async function sumExpensesByCategory({ societyId, logTrace }) {
    const knex = this;
    const categoryExpr = `COALESCE(${EXPENSE_CATEGORIES.NAME}.${EXPENSE_CATEGORIES.COLUMNS.CATEGORY_NAME}, 'Uncategorized')`;
    const query = knex(EXPENSES.NAME)
      .leftJoin(
        EXPENSE_CATEGORIES.NAME,
        `${EXPENSES.NAME}.${EXPENSES.COLUMNS.CATEGORY_ID}`,
        `${EXPENSE_CATEGORIES.NAME}.${EXPENSE_CATEGORIES.COLUMNS.ID}`
      )
      .where({
        [`${EXPENSES.NAME}.${EXPENSES.COLUMNS.SOCIETY_ID}`]: societyId,
        [`${EXPENSES.NAME}.${EXPENSES.COLUMNS.IS_ACTIVE}`]: true,
      })
      .select(knex.raw(`${categoryExpr} as category`))
      .sum(`${EXPENSES.NAME}.${EXPENSES.COLUMNS.AMOUNT} as total_amount`)
      .count('* as count')
      .groupByRaw(categoryExpr)
      .orderByRaw('2 desc');
    logQuery({ logger: fastify.log, query, context: 'Sum Expenses By Category', logTrace });
    return query;
  }

  async function sumPaymentsByWeek({ societyId, logTrace }) {
    const knex = this;
    // Week-of-month buckets (days 1-7, 8-14, 15-21, 22-31) for the current UTC month,
    // matching the UTC "today" used elsewhere in the API.
    const weekExpr = `LEAST(FLOOR((EXTRACT(DAY FROM ${PAYMENTS.COLUMNS.PAYMENT_DATE} AT TIME ZONE 'UTC') - 1) / 7)::int, 3)`;
    const query = knex(PAYMENTS.NAME)
      .where({ [PAYMENTS.COLUMNS.SOCIETY_ID]: societyId, [PAYMENTS.COLUMNS.STATUS]: PAYMENTS.STATUS.SUCCESS })
      .whereRaw(`(${PAYMENTS.COLUMNS.PAYMENT_DATE} AT TIME ZONE 'UTC') >= date_trunc('month', now() AT TIME ZONE 'UTC')`)
      .select(knex.raw(`${weekExpr} as week_index`))
      .sum(`${PAYMENTS.COLUMNS.AMOUNT} as amount`)
      .groupByRaw(weekExpr)
      .orderByRaw(weekExpr);
    logQuery({ logger: fastify.log, query, context: 'Sum Payments By Week', logTrace });
    return query;
  }

  async function getOverdueInvoices({ societyId, limit, logTrace }) {
    const knex = this;
    const query = knex(INVOICES.NAME)
      .where({ [INVOICES.COLUMNS.SOCIETY_ID]: societyId, [INVOICES.COLUMNS.IS_ACTIVE]: true })
      .where(function () {
        this.where({ [INVOICES.COLUMNS.STATUS]: INVOICES.STATUS.OVERDUE }).orWhere(function () {
          this.where(INVOICES.COLUMNS.DUE_DATE, '<', knex.fn.now()).whereIn(INVOICES.COLUMNS.STATUS, [
            INVOICES.STATUS.PENDING,
            INVOICES.STATUS.PARTIAL,
          ]);
        });
      })
      .orderBy(INVOICES.COLUMNS.DUE_DATE, 'asc');
    if (limit) query.limit(limit);
    logQuery({ logger: fastify.log, query, context: 'Get Overdue Invoices', logTrace });
    return query;
  }

  return {
    createMaintenanceHead,
    findAllMaintenanceHeads,
    findMaintenanceHeadById,
    updateMaintenanceHeadById,
    createInvoice,
    createInvoiceLineItems,
    countInvoicesByYear,
    createPenalty,
    findAllPenalties,
    findAllPayments,
    findAllInvoices,
    findInvoiceById,
    findInvoiceLineItems,
    updateInvoiceById,
    updateOverdueInvoices,
    findPaymentByIdempotencyKey,
    createPayment,
    findPaymentsByInvoiceId,
    sumPaidAmountByInvoiceId,
    createExpenseCategory,
    findAllExpenseCategories,
    findExpenseCategoryById,
    countExpensesByCategoryId,
    createExpense,
    findAllExpenses,
    findExpenseById,
    updateExpenseById,
    sumInvoicesByStatus,
    countInvoicesByStatus,
    sumExpensesByStatus,
    sumPaymentsThisMonth,
    sumInvoicesByMonth,
    sumExpensesByCategory,
    sumPaymentsByWeek,
    getOverdueInvoices,
    countDistinctVendors,
  };
}

module.exports = financialsRepo;
