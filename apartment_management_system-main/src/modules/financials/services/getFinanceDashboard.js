const CustomError = require('../../../app/errorHandler/CustomError');
const financialsRepo = require('../repository/financials');
const { requireRole, FINANCE_ROLES } = require('../commons/rbac');
const { INVOICES } = require('../commons/constants');

function getFinanceDashboardService(fastify) {
  return async ({ query, logTrace, user }) => {
    requireRole(FINANCE_ROLES.DASHBOARD_READ, user.role);
    fastify.log.info({ message: 'getFinanceDashboard service', logTrace });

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

    const {
      updateOverdueInvoices,
      sumInvoicesByStatus,
      countInvoicesByStatus,
      sumExpensesByStatus,
      sumPaymentsThisMonth,
      sumInvoicesByMonth,
      sumExpensesByCategory,
      sumPaymentsByWeek,
      getOverdueInvoices,
    } = financialsRepo(fastify);

    await updateOverdueInvoices.call(knex, { societyId, logTrace });

    const TREND_MONTHS = 6;

    const [
      invoiceSums,
      invoiceCounts,
      expenseSums,
      paymentsThisMonth,
      invoicesByMonth,
      expensesByCategory,
      paymentsByWeek,
      overdueInvoices,
    ] = await Promise.all([
      sumInvoicesByStatus.call(knex, { societyId, logTrace }),
      countInvoicesByStatus.call(knex, { societyId, logTrace }),
      sumExpensesByStatus.call(knex, { societyId, logTrace }),
      sumPaymentsThisMonth.call(knex, { societyId, logTrace }),
      sumInvoicesByMonth.call(knex, { societyId, months: TREND_MONTHS, logTrace }),
      sumExpensesByCategory.call(knex, { societyId, logTrace }),
      sumPaymentsByWeek.call(knex, { societyId, logTrace }),
      getOverdueInvoices.call(knex, { societyId, limit: 10, logTrace }),
    ]);

    let totalOutstanding = 0;
    const invoicesByStatus = {};
    invoiceSums.forEach(row => {
      invoicesByStatus[row.status] = {
        total_amount: Number(row.total_amount),
        paid_amount: Number(row.paid_amount),
      };
      if (row.status !== INVOICES.STATUS.PAID) {
        totalOutstanding += Number(row.total_amount) - Number(row.paid_amount);
      }
    });

    const invoiceCountsByStatus = {};
    invoiceCounts.forEach(row => {
      invoiceCountsByStatus[row.status] = Number(row.count);
    });

    Object.keys(invoicesByStatus).forEach(status => {
      invoicesByStatus[status].count = invoiceCountsByStatus[status] || 0;
    });

    const expensesByStatus = {};
    expenseSums.forEach(row => {
      expensesByStatus[row.status] = {
        total_amount: Number(row.total_amount),
        count: Number(row.count),
      };
    });

    // Fill every month bucket in the window so the chart never has gaps.
    const monthTotals = {};
    invoicesByMonth.forEach(row => {
      monthTotals[row.month] = {
        revenue: Number(row.revenue || 0),
        collection: Number(row.collection || 0),
      };
    });
    const revenueTrend = Array.from({ length: TREND_MONTHS }, (_, index) => {
      const d = new Date();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() - (TREND_MONTHS - 1 - index));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      return {
        month: key,
        label: d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
        revenue: monthTotals[key]?.revenue || 0,
        collection: monthTotals[key]?.collection || 0,
      };
    });

    const weekTotals = {};
    paymentsByWeek.forEach(row => {
      weekTotals[Number(row.week_index)] = Number(row.amount || 0);
    });
    const collectionsByWeek = [0, 1, 2, 3].map(index => ({
      week: `W${index + 1}`,
      amount: weekTotals[index] || 0,
    }));

    return {
      invoices: {
        total_outstanding: Math.round(totalOutstanding * 100) / 100,
        by_status: invoicesByStatus,
      },
      expenses: {
        by_status: expensesByStatus,
        by_category: expensesByCategory.map(row => ({
          category: row.category,
          total_amount: Number(row.total_amount || 0),
          count: Number(row.count || 0),
        })),
      },
      revenue_trend: revenueTrend,
      collections_by_week: collectionsByWeek,
      payments_this_month: paymentsThisMonth,
      overdue_invoices: overdueInvoices.map(inv => ({
        ...inv,
        balance_due: Number(inv.total_amount) - Number(inv.paid_amount),
      })),
    };
  };
}

module.exports = getFinanceDashboardService;
