const getFinanceDashboardService = require('../../financials/services/getFinanceDashboard');
const getAllPaymentsService = require('../../financials/services/getAllPayments');
const { aggregate } = require('../common/helpers');

/**
 * Mobile Finance Dashboard - pure aggregation layer.
 * Reuses financials/services/getFinanceDashboard.js almost as-is (revenue
 * card data: invoice totals by status, expenses by status, payments this
 * month, overdue invoices) and financials/services/getAllPayments.js for the
 * recent transactions list. No new SQL: there is no collection-trend
 * time-series service anywhere in the financials module, so that chart data
 * is intentionally omitted here (flagged separately, not invented).
 */
function mobileFinanceDashboardService(fastify) {
  const getFinanceDashboard = getFinanceDashboardService(fastify);
  const getAllPayments = getAllPaymentsService(fastify);

  return async ({ query, user, logTrace }) => {
    const { dashboard, transactions } = await aggregate(
      {
        dashboard: () => getFinanceDashboard({ query, user, logTrace }),
        transactions: () => getAllPayments({ query: { ...query, page: 1, pageSize: 5 }, user, logTrace }),
      },
      { logger: fastify.log, logTrace },
    );

    const invoicesByStatus = dashboard?.invoices?.by_status ?? {};
    const paidCount = invoicesByStatus?.PAID?.count ?? 0;
    const overdueCount = invoicesByStatus?.OVERDUE?.count ?? 0;

    return {
      revenue: {
        total_outstanding: dashboard?.invoices?.total_outstanding ?? 0,
        payments_this_month: dashboard?.payments_this_month ?? null,
      },
      invoices_by_status: invoicesByStatus,
      expenses_by_status: dashboard?.expenses?.by_status ?? {},
      paid_count: paidCount,
      overdue_count: overdueCount,
      overdue_invoices: dashboard?.overdue_invoices ?? [],
      recent_transactions: transactions?.data ?? transactions ?? [],
    };
  };
}

module.exports = mobileFinanceDashboardService;
