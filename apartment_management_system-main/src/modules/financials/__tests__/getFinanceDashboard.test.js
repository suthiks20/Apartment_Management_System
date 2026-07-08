const getFinanceDashboardService = require('../services/getFinanceDashboard');
const financialsRepo = require('../repository/financials');

jest.mock('../repository/financials');

const mockLogTrace = 'trace-xyz';
const adminUser = { user_id: 'user-1', role: 'ADMIN', society_id: 1 };

function currentMonthKeyUTC() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function makeFastify() {
  return {
    log: { info: jest.fn(), error: jest.fn() },
    knex: Promise.resolve(jest.fn()),
  };
}

function mockRepo(overrides = {}) {
  const fns = {
    updateOverdueInvoices: jest.fn().mockResolvedValue(1),
    sumInvoicesByStatus: jest.fn().mockResolvedValue([
      { status: 'PAID', total_amount: '9000', paid_amount: '9000' },
      { status: 'OVERDUE', total_amount: '5000', paid_amount: '1000' },
    ]),
    countInvoicesByStatus: jest.fn().mockResolvedValue([
      { status: 'PAID', count: '3' },
      { status: 'OVERDUE', count: '2' },
    ]),
    sumExpensesByStatus: jest.fn().mockResolvedValue([
      { status: 'APPROVED', total_amount: '1800', count: '4' },
    ]),
    sumPaymentsThisMonth: jest.fn().mockResolvedValue(750),
    sumInvoicesByMonth: jest.fn().mockResolvedValue([
      { month: currentMonthKeyUTC(), revenue: '5000', collection: '1000' },
    ]),
    sumExpensesByCategory: jest.fn().mockResolvedValue([
      { category: 'Utilities', total_amount: '1200', count: '2' },
      { category: 'Housekeeping', total_amount: '600', count: '2' },
    ]),
    sumPaymentsByWeek: jest.fn().mockResolvedValue([
      { week_index: '0', amount: '500' },
      { week_index: '3', amount: '250' },
    ]),
    getOverdueInvoices: jest.fn().mockResolvedValue([
      { id: 'inv-1', total_amount: '5000', paid_amount: '1000' },
    ]),
    ...overrides,
  };
  financialsRepo.mockReturnValue(fns);
  return fns;
}

describe('getFinanceDashboard service', () => {
  it('throws 422 when SUPER_ADMIN omits society_id', async () => {
    mockRepo();
    const service = getFinanceDashboardService(makeFastify());
    await expect(
      service({ query: {}, logTrace: mockLogTrace, user: { ...adminUser, role: 'SUPER_ADMIN' } })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it('returns non-zero aggregates when active invoices/expenses exist', async () => {
    mockRepo();
    const service = getFinanceDashboardService(makeFastify());
    const result = await service({ query: {}, logTrace: mockLogTrace, user: adminUser });

    expect(result.invoices.by_status).toEqual({
      PAID: { total_amount: 9000, paid_amount: 9000, count: 3 },
      OVERDUE: { total_amount: 5000, paid_amount: 1000, count: 2 },
    });
    // Outstanding excludes PAID invoices: 5000 - 1000.
    expect(result.invoices.total_outstanding).toBe(4000);
    expect(result.expenses.by_status).toEqual({ APPROVED: { total_amount: 1800, count: 4 } });
    expect(result.expenses.by_category).toEqual([
      { category: 'Utilities', total_amount: 1200, count: 2 },
      { category: 'Housekeeping', total_amount: 600, count: 2 },
    ]);
    expect(result.payments_this_month).toBe(750);
    expect(result.overdue_invoices).toEqual([
      { id: 'inv-1', total_amount: '5000', paid_amount: '1000', balance_due: 4000 },
    ]);
  });

  it('returns a filled 6-month revenue trend ending at the current month', async () => {
    mockRepo();
    const service = getFinanceDashboardService(makeFastify());
    const result = await service({ query: {}, logTrace: mockLogTrace, user: adminUser });

    expect(result.revenue_trend).toHaveLength(6);
    const last = result.revenue_trend[5];
    expect(last.month).toBe(currentMonthKeyUTC());
    expect(last.revenue).toBe(5000);
    expect(last.collection).toBe(1000);
    // Months without invoices are zero-filled, not omitted.
    expect(result.revenue_trend[0]).toMatchObject({ revenue: 0, collection: 0 });
  });

  it('returns four week buckets for the current month collections', async () => {
    mockRepo();
    const service = getFinanceDashboardService(makeFastify());
    const result = await service({ query: {}, logTrace: mockLogTrace, user: adminUser });

    expect(result.collections_by_week).toEqual([
      { week: 'W1', amount: 500 },
      { week: 'W2', amount: 0 },
      { week: 'W3', amount: 0 },
      { week: 'W4', amount: 250 },
    ]);
  });
});
