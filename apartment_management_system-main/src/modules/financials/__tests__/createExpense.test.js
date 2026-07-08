const createExpenseService = require('../services/createExpense');

const mockUser = { user_id: 'user-1', role: 'ACCOUNTANT', society_id: 1 };
const mockLogTrace = 'trace-exp';
const mockCategory = { id: 'cat-1', society_id: 1, is_active: true };

const baseBody = {
  category_id: 'cat-1',
  expense_date: '2026-06-01',
  description: 'Office supplies',
  amount: 3000,
};

function makeFastify(categoryOverride = mockCategory) {
  const mockKnex = jest.fn();
  mockKnex.fn = { now: jest.fn().mockReturnValue('NOW()') };
  mockKnex.raw = jest.fn().mockReturnValue('gen_random_uuid()');

  mockKnex.mockImplementation(tableName => ({
    where: jest.fn().mockReturnThis(),
    first: jest.fn().mockResolvedValue(tableName === 'expense_categories' ? categoryOverride : null),
    insert: jest.fn().mockReturnThis(),
    returning: jest.fn().mockResolvedValue([{ id: 'exp-new', status: 'APPROVED', amount: 3000 }]),
  }));

  return {
    log: { info: jest.fn(), error: jest.fn() },
    knex: Promise.resolve(mockKnex),
  };
}

describe('createExpense service', () => {
  beforeEach(() => {
    delete process.env.EXPENSE_APPROVAL_THRESHOLD;
  });

  it('throws 403 when role is RESIDENT', async () => {
    const fastify = makeFastify();
    const service = createExpenseService(fastify);
    await expect(
      service({ body: baseBody, logTrace: mockLogTrace, user: { ...mockUser, role: 'RESIDENT' } })
    ).rejects.toMatchObject({ _code: 403 });
  });

  it('throws 404 when category not found', async () => {
    const fastify = makeFastify(null);
    const service = createExpenseService(fastify);
    await expect(
      service({ body: baseBody, logTrace: mockLogTrace, user: mockUser })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it('auto-approves expense below default threshold (5000)', async () => {
    const fastify = makeFastify();
    const service = createExpenseService(fastify);
    const result = await service({ body: { ...baseBody, amount: 3000 }, logTrace: mockLogTrace, user: mockUser });
    expect(result.status).toBe('APPROVED');
  });

  it('sets status PENDING for expense above threshold', async () => {
    process.env.EXPENSE_APPROVAL_THRESHOLD = '2000';

    const mockKnex = jest.fn();
    mockKnex.fn = { now: jest.fn().mockReturnValue('NOW()') };
    mockKnex.raw = jest.fn().mockReturnValue('gen_random_uuid()');

    mockKnex.mockImplementation(tableName => ({
      where: jest.fn().mockReturnThis(),
      first: jest.fn().mockResolvedValue(tableName === 'expense_categories' ? mockCategory : null),
      insert: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([{ id: 'exp-new', status: 'PENDING', amount: 3000 }]),
    }));

    const fastify = { log: { info: jest.fn(), error: jest.fn() }, knex: Promise.resolve(mockKnex) };
    const service = createExpenseService(fastify);
    const result = await service({ body: { ...baseBody, amount: 3000 }, logTrace: mockLogTrace, user: mockUser });
    expect(result.status).toBe('PENDING');
  });
});
