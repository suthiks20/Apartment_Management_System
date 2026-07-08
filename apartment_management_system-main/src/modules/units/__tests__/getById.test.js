jest.mock('../repository/units');

const getUnitsByIdService = require('../services/getById');
const unitsRepo = require('../repository/units');

const mockFastify = {
  log: { info: jest.fn() },
  knex: Promise.resolve()
};

const mockRepo = { findById: jest.fn() };
unitsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

describe('getUnitsByIdService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFastify.knex = Promise.resolve(mockKnex);
    service = getUnitsByIdService(mockFastify);
  });

  it('returns unit record when found', async () => {
    const unit = { unit_id: 1, unit_number: 'A-101', unit_type: '2BHK', is_active: true };
    mockRepo.findById.mockResolvedValue(unit);

    const result = await service({ params: { id: 1 }, logTrace: 'trace-1' });

    expect(result).toMatchObject({ unit_id: 1, unit_number: 'A-101' });
    expect(mockRepo.findById).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it('throws 404 when unit not found', async () => {
    mockRepo.findById.mockResolvedValue(null);

    await expect(service({ params: { id: 999 }, logTrace: 'trace-1' }))
      .rejects.toMatchObject({ _code: 404 });
  });
});
