jest.mock('../repository/residents');

const deleteResidentsService = require('../services/delete');
const residentsRepo = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn() },
  knex: Promise.resolve()
};

const mockRepo = {
  findById: jest.fn(),
  softDeleteById: jest.fn(),
  softDeleteVehiclesByResident: jest.fn(),
  softDeletePetsByResident: jest.fn()
};
residentsRepo.mockReturnValue(mockRepo);

const mockCountQuery = { count: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue({ cnt: '0' }) };
const mockUpdateQuery = { where: jest.fn().mockReturnThis(), update: jest.fn().mockResolvedValue(1) };
const mockKnex = jest.fn(table => {
  if (table === 'residents') return { where: jest.fn().mockReturnThis(), whereNot: jest.fn().mockReturnThis(), ...mockCountQuery };
  if (table === 'units') return mockUpdateQuery;
  return {};
});

describe('deleteResidentsService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFastify.knex = Promise.resolve(mockKnex);
    service = deleteResidentsService(mockFastify);
  });

  it('soft-deletes resident and deactivates related vehicles/pets', async () => {
    const resident = { id: 'uuid-1', unit_id: 1, is_active: true };
    mockRepo.findById.mockResolvedValue(resident);
    mockRepo.softDeleteById.mockResolvedValue({ id: 'uuid-1', is_active: false });
    mockRepo.softDeleteVehiclesByResident.mockResolvedValue(1);
    mockRepo.softDeletePetsByResident.mockResolvedValue(1);

    const result = await service({ params: { id: 'uuid-1' }, logTrace: 'trace-1' });

    expect(result).toMatchObject({ id: 'uuid-1', is_active: false });
    expect(mockRepo.softDeleteVehiclesByResident).toHaveBeenCalledWith(expect.objectContaining({ resident_id: 'uuid-1' }));
    expect(mockRepo.softDeletePetsByResident).toHaveBeenCalledWith(expect.objectContaining({ resident_id: 'uuid-1' }));
  });

  it('throws 404 when resident not found', async () => {
    mockRepo.findById.mockResolvedValue(null);

    await expect(service({ params: { id: 'uuid-999' }, logTrace: 'trace-1' }))
      .rejects.toMatchObject({ _code: 404 });
  });

  it('throws 404 when resident already inactive', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'uuid-1', is_active: false });

    await expect(service({ params: { id: 'uuid-1' }, logTrace: 'trace-1' }))
      .rejects.toMatchObject({ _code: 404 });
  });
});
