const createMaintenanceHeadService = require('../services/createMaintenanceHead');

const mockKnex = jest.fn();
mockKnex.raw = jest.fn().mockReturnValue('gen_random_uuid()');
mockKnex.fn = { now: jest.fn().mockReturnValue('NOW()') };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
  knex: Promise.resolve(mockKnex),
};

const mockUser = { user_id: 'user-1', role: 'ADMIN', society_id: 1 };
const mockLogTrace = 'trace-123';

describe('createMaintenanceHead service', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws 403 when role is RESIDENT', async () => {
    const service = createMaintenanceHeadService(mockFastify)({ body: {}, logTrace: mockLogTrace, user: { ...mockUser, role: 'RESIDENT' } });
    await expect(service).rejects.toMatchObject({ _code: 403 });
  });

  it('throws 409 when head_name already exists for society', async () => {
    mockKnex.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      first: jest.fn().mockResolvedValue({ id: 'existing-id', head_name: 'General' }),
    });

    const service = createMaintenanceHeadService(mockFastify);
    await expect(
      service({
        body: { head_name: 'General', head_type: 'MAINTENANCE', calculation_basis: 'FLAT', amount: 500, frequency: 'MONTHLY' },
        logTrace: mockLogTrace,
        user: mockUser,
      })
    ).rejects.toMatchObject({ _code: 409 });
  });

  it('creates maintenance head successfully when no duplicate', async () => {
    let callCount = 0;
    mockKnex.mockImplementation(tableName => {
      if (tableName === 'maintenance_heads') {
        callCount++;
        if (callCount === 1) {
          return { where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue(null) };
        }
        return {
          insert: jest.fn().mockReturnThis(),
          returning: jest.fn().mockResolvedValue([{ id: 'new-id', head_name: 'General', society_id: 1 }]),
        };
      }
      return { insert: jest.fn().mockReturnThis(), returning: jest.fn().mockResolvedValue([{}]) };
    });

    const service = createMaintenanceHeadService(mockFastify);
    const result = await service({
      body: { head_name: 'General', head_type: 'MAINTENANCE', calculation_basis: 'FLAT', amount: 500, frequency: 'MONTHLY' },
      logTrace: mockLogTrace,
      user: mockUser,
    });

    expect(result).toMatchObject({ id: 'new-id' });
  });
});
