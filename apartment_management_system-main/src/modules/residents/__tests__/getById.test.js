jest.mock('../repository/residents');

const getResidentsByIdService = require('../services/getById');
const residentsRepo = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn() },
  knex: Promise.resolve()
};

const mockRepo = { findById: jest.fn() };
residentsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

describe('getResidentsByIdService', () => {
  let service;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFastify.knex = Promise.resolve(mockKnex);
    service = getResidentsByIdService(mockFastify);
  });

  it('returns resident record when found', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'uuid-1', full_name: 'Test User', is_active: true });

    const result = await service({ params: { id: 'uuid-1' }, logTrace: 'trace-1' });

    expect(result).toMatchObject({ id: 'uuid-1', full_name: 'Test User' });
  });

  it('throws 404 when resident not found', async () => {
    mockRepo.findById.mockResolvedValue(null);

    await expect(service({ params: { id: 'uuid-999' }, logTrace: 'trace-1' }))
      .rejects.toMatchObject({ _code: 404 });
  });

  it('decrypts id_proof_number when present', async () => {
    process.env.ENCRYPTION_KEY = 'a'.repeat(64);
    const { encrypt } = require('../commons/crypto');
    const encrypted = encrypt('AADHAAR-12345');
    mockRepo.findById.mockResolvedValue({ id: 'uuid-1', id_proof_number: encrypted });

    const result = await service({ params: { id: 'uuid-1' }, logTrace: 'trace-1' });

    expect(result.id_proof_number).toBe('AADHAAR-12345');
  });
});
