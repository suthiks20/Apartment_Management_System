jest.mock('../repository/residents');

const getAllResidentsService = require('../services/getAll');
const residentsRepo = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn() },
  knex: Promise.resolve()
};

const mockRepo = { findAll: jest.fn() };
residentsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

describe('getAllResidentsService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFastify.knex = Promise.resolve(mockKnex);
    service = getAllResidentsService(mockFastify);
  });

  it('returns paginated residents list', async () => {
    const paginatedResult = {
      data: [{ id: 'uuid-1', full_name: 'Test User' }],
      meta: { pagination: { total: 1, page: 1, page_size: 10, total_pages: 1 } }
    };
    mockRepo.findAll.mockResolvedValue(paginatedResult);

    const result = await service({ query: { society_id: 1 }, logTrace: 'trace-1' });

    expect(result).toEqual(paginatedResult);
    expect(mockRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ filters: expect.objectContaining({ society_id: 1 }) })
    );
  });

  it('passes resident_type filter when provided', async () => {
    mockRepo.findAll.mockResolvedValue({ data: [], meta: {} });

    await service({ query: { society_id: 1, resident_type: 'OWNER', page: 2, pageSize: 5 }, logTrace: 'trace-1' });

    expect(mockRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        filters: expect.objectContaining({ resident_type: 'OWNER' }),
        page: 2,
        pageSize: 5
      })
    );
  });
});
