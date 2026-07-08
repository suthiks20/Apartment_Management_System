jest.mock('../repository/residents');

const createResidentsService = require('../services/create');
const residentsRepo = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
  knex: Promise.resolve()
};

const mockRepo = {
  createOne: jest.fn(),
  findByUnitAndRelationship: jest.fn()
};

residentsRepo.mockReturnValue(mockRepo);

const mockKnex = jest.fn();

describe('createResidentsService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFastify.knex = Promise.resolve(mockKnex);
    service = createResidentsService(mockFastify);
    mockKnex.mockReturnValue({ where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue({ unit_id: 1, society_id: 1, is_active: true }) });
  });

  it('creates a resident successfully with non-PRIMARY relationship', async () => {
    const body = {
      society_id: 1, unit_id: 1, full_name: 'Test User',
      mobile_primary: '9999999999', move_in_date: '2024-01-01',
      relationship: 'SPOUSE', resident_type: 'FAMILY'
    };
    mockRepo.createOne.mockResolvedValue({ id: 'uuid-1', ...body });

    const result = await service({ body, logTrace: 'trace-1' });

    expect(result).toMatchObject({ id: 'uuid-1', full_name: 'Test User' });
    expect(mockRepo.createOne).toHaveBeenCalledTimes(1);
  });

  it('throws 422 when creating a second PRIMARY resident on same unit', async () => {
    const body = {
      society_id: 1, unit_id: 1, full_name: 'Second Primary',
      mobile_primary: '9999999998', move_in_date: '2024-01-01',
      relationship: 'PRIMARY', resident_type: 'OWNER'
    };
    mockRepo.findByUnitAndRelationship.mockResolvedValue({ id: 'existing-uuid', relationship: 'PRIMARY' });

    await expect(service({ body, logTrace: 'trace-1' })).rejects.toMatchObject({ _code: 422 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('throws 404 when unit not found', async () => {
    const body = {
      society_id: 1, unit_id: 999, full_name: 'Test User',
      mobile_primary: '9999999999', move_in_date: '2024-01-01',
      relationship: 'PRIMARY', resident_type: 'OWNER'
    };
    mockKnex.mockReturnValue({ where: jest.fn().mockReturnThis(), first: jest.fn().mockResolvedValue(null) });

    await expect(service({ body, logTrace: 'trace-1' })).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('encrypts id_proof_number before insert', async () => {
    process.env.ENCRYPTION_KEY = 'a'.repeat(64);
    const body = {
      society_id: 1, unit_id: 1, full_name: 'Test User',
      mobile_primary: '9999999999', move_in_date: '2024-01-01',
      relationship: 'SPOUSE', id_proof_number: '123456789012'
    };
    mockRepo.createOne.mockImplementation(({ input }) => Promise.resolve(input));

    const result = await service({ body, logTrace: 'trace-1' });

    expect(result.id_proof_number).not.toBe('123456789012');
    expect(result.id_proof_number).toContain(':');
  });
});
