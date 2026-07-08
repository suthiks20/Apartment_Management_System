const approveExpenseService = require('../services/approveExpense');

const mockUser = { user_id: 'user-1', role: 'ADMIN', society_id: 1 };
const mockLogTrace = 'trace-xyz';
const mockExpense = { id: 'exp-1', status: 'PENDING', society_id: 1 };

function makeFastify(expenseOverride = mockExpense) {
  const mockKnex = jest.fn();
  mockKnex.fn = { now: jest.fn().mockReturnValue('NOW()') };
  mockKnex.raw = jest.fn().mockReturnValue('gen_random_uuid()');

  mockKnex.mockImplementation(tableName => ({
    where: jest.fn().mockReturnThis(),
    first: jest.fn().mockResolvedValue(tableName === 'expenses' ? expenseOverride : null),
    update: jest.fn().mockReturnThis(),
    returning: jest.fn().mockResolvedValue([{ ...expenseOverride, status: 'APPROVED' }]),
    insert: jest.fn().mockReturnThis(),
  }));

  return {
    log: { info: jest.fn(), error: jest.fn() },
    knex: Promise.resolve(mockKnex),
  };
}

describe('approveExpense service', () => {
  it('throws 403 when role is ACCOUNTANT', async () => {
    const fastify = makeFastify();
    const service = approveExpenseService(fastify);
    await expect(
      service({ body: { action: 'APPROVED' }, params: { id: 'exp-1' }, logTrace: mockLogTrace, user: { ...mockUser, role: 'ACCOUNTANT' } })
    ).rejects.toMatchObject({ _code: 403 });
  });

  it('throws 404 when expense not found', async () => {
    const fastify = makeFastify(null);
    const service = approveExpenseService(fastify);
    await expect(
      service({ body: { action: 'APPROVED' }, params: { id: 'exp-not-found' }, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it('throws 422 when expense is not PENDING', async () => {
    const fastify = makeFastify({ ...mockExpense, status: 'APPROVED' });
    const service = approveExpenseService(fastify);
    await expect(
      service({ body: { action: 'APPROVED' }, params: { id: 'exp-1' }, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it('throws 422 when rejecting without a reason', async () => {
    const fastify = makeFastify();
    const service = approveExpenseService(fastify);
    await expect(
      service({ body: { action: 'REJECTED' }, params: { id: 'exp-1' }, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it('approves expense successfully', async () => {
    const fastify = makeFastify();
    const service = approveExpenseService(fastify);
    const result = await service({
      body: { action: 'APPROVED' },
      params: { id: 'exp-1' },
      logTrace: mockLogTrace,
      user: mockUser,
    });
    expect(result).toMatchObject({ status: 'APPROVED' });
  });

  it('rejects expense with reason', async () => {
    const fastify = makeFastify();
    fastify.knex = Promise.resolve(
      Object.assign(jest.fn().mockImplementation(tableName => ({
        where: jest.fn().mockReturnThis(),
        first: jest.fn().mockResolvedValue(tableName === 'expenses' ? mockExpense : null),
        update: jest.fn().mockReturnThis(),
        returning: jest.fn().mockResolvedValue([{ ...mockExpense, status: 'REJECTED', rejection_reason: 'Not valid' }]),
        insert: jest.fn().mockReturnThis(),
      })), { fn: { now: jest.fn() }, raw: jest.fn().mockReturnValue('uuid') })
    );
    const service = approveExpenseService(fastify);
    const result = await service({
      body: { action: 'REJECTED', rejection_reason: 'Not valid' },
      params: { id: 'exp-1' },
      logTrace: mockLogTrace,
      user: mockUser,
    });
    expect(result).toMatchObject({ status: 'REJECTED' });
  });
});
