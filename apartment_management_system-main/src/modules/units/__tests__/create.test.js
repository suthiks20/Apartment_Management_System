jest.mock('../repository/units');

const createUnitsService = require('../services/create');
const unitsRepo = require('../repository/units');

const mockFastify = {
  log: { info: jest.fn() },
  knex: Promise.resolve()
};

const mockRepo = {
  createOne: jest.fn(),
  findBlockById: jest.fn()
};
unitsRepo.mockReturnValue(mockRepo);

const mockIncrementQuery = { where: jest.fn().mockReturnThis(), increment: jest.fn().mockResolvedValue(1) };
const mockKnex = jest.fn(table => {
  if (table === 'societies') return mockIncrementQuery;
  return {};
});

describe('createUnitsService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFastify.knex = Promise.resolve(mockKnex);
    service = createUnitsService(mockFastify);
  });

  it('creates a unit successfully without block_id', async () => {
    const body = { society_id: 1, unit_number: 'A-101', unit_type: '2BHK', ownership_type: 'OWNED' };
    mockRepo.createOne.mockResolvedValue({ unit_id: 1, ...body });

    const result = await service({ body, logTrace: 'trace-1' });

    expect(result).toMatchObject({ unit_id: 1, unit_number: 'A-101' });
    expect(mockRepo.createOne).toHaveBeenCalledTimes(1);
  });

  it('throws 404 when block_id not found', async () => {
    const body = { society_id: 1, block_id: 999, unit_number: 'A-101', unit_type: '2BHK' };
    mockRepo.findBlockById.mockResolvedValue(null);

    await expect(service({ body, logTrace: 'trace-1' })).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('throws 404 when block belongs to different society', async () => {
    const body = { society_id: 1, block_id: 5, unit_number: 'A-101', unit_type: '2BHK' };
    mockRepo.findBlockById.mockResolvedValue({ block_id: 5, society_id: 2, is_active: true });

    await expect(service({ body, logTrace: 'trace-1' })).rejects.toMatchObject({ _code: 404 });
  });

  it('increments societies.total_units after creating unit', async () => {
    const body = { society_id: 1, unit_number: 'A-101', unit_type: '2BHK' };
    mockRepo.createOne.mockResolvedValue({ unit_id: 1, ...body });

    await service({ body, logTrace: 'trace-1' });

    expect(mockKnex).toHaveBeenCalledWith('societies');
  });
});
