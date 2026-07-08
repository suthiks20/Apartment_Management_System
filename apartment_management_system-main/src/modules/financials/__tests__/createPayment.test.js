const createPaymentService = require('../services/createPayment');

const mockUser = { user_id: 'user-1', role: 'ACCOUNTANT', society_id: 1 };
const mockLogTrace = 'trace-abc';

const mockInvoice = {
  id: 'inv-1',
  unit_id: 10,
  society_id: 1,
  status: 'PENDING',
  total_amount: '1000',
  paid_amount: '0',
};

const baseBody = {
  amount: 500,
  payment_mode: 'UPI',
  idempotency_key: 'idem-key-1',
};

function makeFastify(invoiceOverride = mockInvoice) {
  const mockKnex = jest.fn();
  mockKnex.fn = { now: jest.fn().mockReturnValue('NOW()') };
  mockKnex.raw = jest.fn().mockReturnValue('gen_random_uuid()');
  mockKnex.transaction = jest.fn(cb => cb(mockKnex));

  mockKnex.mockImplementation(tableName => ({
    where: jest.fn().mockReturnThis(),
    whereIn: jest.fn().mockReturnThis(),
    first: jest.fn().mockResolvedValue(tableName === 'invoices' ? invoiceOverride : null),
    insert: jest.fn().mockReturnThis(),
    returning: jest.fn().mockResolvedValue([{ id: 'pay-1', amount: 500 }]),
    forUpdate: jest.fn().mockReturnThis(),
    sum: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
  }));

  return {
    log: { info: jest.fn(), error: jest.fn() },
    knex: Promise.resolve(mockKnex),
    _knex: mockKnex,
  };
}

describe('createPayment service', () => {
  it('throws 403 when role is RESIDENT', async () => {
    const fastify = makeFastify();
    const service = createPaymentService(fastify);
    await expect(
      service({ body: baseBody, params: { id: 'inv-1' }, logTrace: mockLogTrace, user: { ...mockUser, role: 'RESIDENT' } })
    ).rejects.toMatchObject({ _code: 403 });
  });

  it('throws 404 when invoice not found', async () => {
    const fastify = makeFastify(null);
    const service = createPaymentService(fastify);
    await expect(
      service({ body: baseBody, params: { id: 'inv-not-found' }, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it('throws 422 when invoice is already PAID', async () => {
    const fastify = makeFastify({ ...mockInvoice, status: 'PAID' });
    const service = createPaymentService(fastify);
    await expect(
      service({ body: baseBody, params: { id: 'inv-1' }, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it('returns isExisting:true when idempotency key already exists', async () => {
    const existingPayment = { id: 'pay-existing', idempotency_key: 'idem-key-1' };
    const fastify = makeFastify();

    fastify._knex.mockImplementation(tableName => ({
      where: jest.fn().mockReturnThis(),
      first: jest.fn().mockResolvedValue(tableName === 'invoices' ? mockInvoice : existingPayment),
      forUpdate: jest.fn().mockReturnThis(),
    }));

    const service = createPaymentService(fastify);
    const result = await service({ body: baseBody, params: { id: 'inv-1' }, logTrace: mockLogTrace, user: mockUser });
    expect(result.isExisting).toBe(true);
    expect(result.payment.id).toBe('pay-existing');
  });
});
