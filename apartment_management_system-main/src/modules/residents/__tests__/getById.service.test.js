'use strict';

/**
 * AUDIT TEST: residents/services/getById.js
 *
 * Uses findByIdWithJoins (NOT findById — the existing test mocks wrong method).
 * Throws 404 CustomError when record not found.
 *
 * BUG DOCUMENTED (existing getById.test.js):
 *   - Mocks `mockRepo.findById` but actual repo function is `findByIdWithJoins`
 *   - All tests in existing file fail because the mock is never called
 */

jest.mock('../repository/residents');

const getResidentsByIdService = require('../services/getById');
const residentsRepo            = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
};

const mockRepo = {
  findByIdWithJoins: jest.fn(), // ← CORRECT function name
};

residentsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

beforeEach(() => {
  jest.clearAllMocks();
  mockFastify.knex = Promise.resolve(mockKnex);
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('getResidentsByIdService — happy path', () => {
  it('[PASS] returns resident record when found (calls findByIdWithJoins)', async () => {
    const resident = {
      id: 'uuid-100', full_name: 'Alice Owner', resident_type: 'OWNER',
      unit_number: 'A-101', block_name: 'Block A', is_active: true,
    };
    mockRepo.findByIdWithJoins.mockResolvedValue(resident);

    const service = getResidentsByIdService(mockFastify);
    const result  = await service({ params: { id: 'uuid-100' }, logTrace: 'tr-1' });

    expect(result).toMatchObject({ id: 'uuid-100', full_name: 'Alice Owner' });
    expect(mockRepo.findByIdWithJoins).toHaveBeenCalledTimes(1);
    expect(mockRepo.findByIdWithJoins).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'uuid-100' })
    );
  });

  it('[PASS] returns resident with lease info when present', async () => {
    const resident = {
      id: 'uuid-200', full_name: 'Tenant Bob', resident_type: 'TENANT',
      lease_id: 'lease-1', lease_start: '2024-01-01', monthly_rent: 15000,
    };
    mockRepo.findByIdWithJoins.mockResolvedValue(resident);

    const service = getResidentsByIdService(mockFastify);
    const result  = await service({ params: { id: 'uuid-200' }, logTrace: 'tr-2' });

    expect(result.lease_id).toBe('lease-1');
    expect(result.monthly_rent).toBe(15000);
  });

  it('[PASS] returns resident with null lease fields when no lease', async () => {
    const resident = {
      id: 'uuid-300', full_name: 'Owner Carol', resident_type: 'OWNER',
      lease_id: null, lease_start: null, monthly_rent: null,
    };
    mockRepo.findByIdWithJoins.mockResolvedValue(resident);

    const service = getResidentsByIdService(mockFastify);
    const result  = await service({ params: { id: 'uuid-300' }, logTrace: 'tr-3' });

    expect(result.lease_id).toBeNull();
  });
});

describe('getResidentsByIdService — not found / errors', () => {
  it('[FAIL] throws 404 when resident not found (returns null)', async () => {
    mockRepo.findByIdWithJoins.mockResolvedValue(null);

    const service = getResidentsByIdService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-nonexistent' }, logTrace: 'tr-404' })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.findByIdWithJoins).toHaveBeenCalledTimes(1);
  });

  it('[FAIL] throws 404 when resident not found (returns undefined)', async () => {
    mockRepo.findByIdWithJoins.mockResolvedValue(undefined);

    const service = getResidentsByIdService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-undefined' }, logTrace: 'tr-undef' })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it('[FAIL] propagates database error from findByIdWithJoins', async () => {
    mockRepo.findByIdWithJoins.mockRejectedValue(new Error('DB connection failed'));

    const service = getResidentsByIdService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-100' }, logTrace: 'tr-dberr' })
    ).rejects.toThrow('DB connection failed');
  });
});

describe('getResidentsByIdService — wrong mock documentation', () => {
  it('[FAIL-DOC] existing test mocks findById (wrong) — service throws TypeError when findByIdWithJoins is undefined', async () => {
    // Document that the existing getById.test.js mocks `findById` but
    // the actual service uses `findByIdWithJoins`. When the wrong name is mocked,
    // findByIdWithJoins is undefined → TypeError on every call.
    const wrongMockRepo = { findById: jest.fn().mockResolvedValue({ id: 'fake' }) };
    residentsRepo.mockReturnValue(wrongMockRepo);

    const service = getResidentsByIdService(mockFastify);

    // Service will throw TypeError because findByIdWithJoins is undefined
    await expect(
      service({ params: { id: 'any' }, logTrace: 'tr-doc' })
    ).rejects.toBeInstanceOf(TypeError);

    // Restore correct mock for any subsequent tests
    residentsRepo.mockReturnValue(mockRepo);
  });
});
