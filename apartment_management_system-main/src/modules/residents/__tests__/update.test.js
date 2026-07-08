jest.mock('../repository/residents');

const updateResidentsService = require('../services/update');
const residentsRepo = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn() },
  knex: Promise.resolve()
};

const mockRepo = {
  findById: jest.fn(),
  updateById: jest.fn(),
  findByUnitAndRelationship: jest.fn()
};
residentsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

describe('updateResidentsService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFastify.knex = Promise.resolve(mockKnex);
    service = updateResidentsService(mockFastify);
  });

  it('updates resident successfully', async () => {
    const existing = { id: 'uuid-1', full_name: 'Old Name', society_id: 1, unit_id: 1, is_active: true };
    mockRepo.findById.mockResolvedValue(existing);
    mockRepo.updateById.mockResolvedValue({ ...existing, full_name: 'New Name' });

    const result = await service({ params: { id: 'uuid-1' }, body: { full_name: 'New Name' }, logTrace: 'trace-1' });

    expect(result.full_name).toBe('New Name');
    expect(mockRepo.updateById).toHaveBeenCalledWith(
      expect.objectContaining({ input: expect.objectContaining({ full_name: 'New Name' }) })
    );
  });

  it('throws 404 when resident not found', async () => {
    mockRepo.findById.mockResolvedValue(null);

    await expect(service({ params: { id: 'uuid-999' }, body: { full_name: 'Test' }, logTrace: 'trace-1' }))
      .rejects.toMatchObject({ _code: 404 });
  });

  it('strips society_id and unit_id from update payload', async () => {
    const existing = { id: 'uuid-1', society_id: 1, unit_id: 1, is_active: true };
    mockRepo.findById.mockResolvedValue(existing);
    mockRepo.updateById.mockResolvedValue(existing);

    await service({ params: { id: 'uuid-1' }, body: { full_name: 'Test', society_id: 99, unit_id: 99 }, logTrace: 'trace-1' });

    const callInput = mockRepo.updateById.mock.calls[0][0].input;
    expect(callInput.society_id).toBeUndefined();
    expect(callInput.unit_id).toBeUndefined();
  });

  it('throws 422 when changing to PRIMARY and another PRIMARY exists', async () => {
    const existing = { id: 'uuid-1', society_id: 1, unit_id: 1, relationship: 'SPOUSE', is_active: true };
    mockRepo.findById.mockResolvedValue(existing);
    mockRepo.findByUnitAndRelationship.mockResolvedValue({ id: 'other-uuid', relationship: 'PRIMARY' });

    await expect(service({ params: { id: 'uuid-1' }, body: { relationship: 'PRIMARY' }, logTrace: 'trace-1' }))
      .rejects.toMatchObject({ _code: 422 });
  });
});
