const createInvoiceService = require('../services/createInvoice');

const mockUser = { user_id: 'user-1', role: 'ADMIN', society_id: 1 };
const mockLogTrace = 'trace-123';

const baseBody = {
  unit_id: 10,
  resident_id: 'res-uuid',
  billing_period: 'JUN-2026',
  invoice_date: '2026-06-01',
  due_date: '2026-06-15',
  line_items: [
    { maintenance_head_id: 'head-1', description: 'Monthly maintenance', quantity: 1, rate: 1000, gst_rate: 18 },
  ],
};

function makeFastify(overrides = {}) {
  const knexChain = {
    where: jest.fn().mockReturnThis(),
    whereIn: jest.fn().mockReturnThis(),
    first: jest.fn().mockResolvedValue(null),
    insert: jest.fn().mockReturnThis(),
    returning: jest.fn().mockResolvedValue([{ id: 'inv-1', total_amount: 1180, paid_amount: 0 }]),
    raw: jest.fn().mockReturnValue('gen_random_uuid()'),
    fn: { now: jest.fn().mockReturnValue('NOW()') },
  };

  const mockKnex = jest.fn().mockReturnValue(knexChain);
  mockKnex.fn = { now: jest.fn().mockReturnValue('NOW()') };
  mockKnex.raw = jest.fn().mockResolvedValue([]);
  mockKnex.transaction = jest.fn(cb => cb(mockKnex));

  return {
    log: { info: jest.fn(), error: jest.fn() },
    knex: Promise.resolve(mockKnex),
    _knex: mockKnex,
    ...overrides,
  };
}

describe('createInvoice service', () => {
  it('throws 403 when role is RESIDENT', async () => {
    const fastify = makeFastify();
    const service = createInvoiceService(fastify);
    await expect(
      service({ body: baseBody, query: {}, logTrace: mockLogTrace, user: { ...mockUser, role: 'RESIDENT' } })
    ).rejects.toMatchObject({ _code: 403 });
  });

  it('throws 400 when due_date is before invoice_date', async () => {
    const fastify = makeFastify();
    const service = createInvoiceService(fastify);
    await expect(
      service({
        body: { ...baseBody, due_date: '2026-05-01' },
        query: {},
        logTrace: mockLogTrace,
        user: mockUser,
      })
    ).rejects.toMatchObject({ _code: 400 });
  });

  it('throws 404 when unit not found', async () => {
    const fastify = makeFastify();
    fastify._knex.mockImplementation(tableName => {
      if (tableName === 'units') return { where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue(null) };
      return { where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue({ id: 'x' }) };
    });

    const service = createInvoiceService(fastify);
    await expect(
      service({ body: baseBody, query: {}, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it('throws 409 when duplicate invoice exists for unit + billing_period', async () => {
    const fastify = makeFastify();
    fastify._knex.mockImplementation(tableName => {
      if (tableName === 'units') return { where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue({ unit_id: 10 }) };
      if (tableName === 'residents') return { where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue({ id: 'res-uuid' }) };
      if (tableName === 'invoices') return { where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue({ id: 'dup' }) };
      return { where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue(null) };
    });

    const service = createInvoiceService(fastify);
    await expect(
      service({ body: baseBody, query: {}, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 409 });
  });
});
