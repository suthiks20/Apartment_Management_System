'use strict';

/**
 * AUDIT TEST: units/services/getById.js
 *
 * Uses findByIdWithResidents (NOT findById — existing test mocks wrong method).
 * Throws 404 when unit not found.
 *
 * BUG DOCUMENTED (existing getById.test.js):
 *   - Mocks `findById` but actual repo function is `findByIdWithResidents`
 *   - Both tests fail because the mock is never called
 */

jest.mock('../repository/units');

const getUnitsByIdService = require('../services/getById');
const unitsRepo           = require('../repository/units');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
};

const mockRepo = {
  findByIdWithResidents: jest.fn(), // ← CORRECT function name
};

unitsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

beforeEach(() => {
  jest.clearAllMocks();
  mockFastify.knex = Promise.resolve(mockKnex);
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('getUnitsByIdService — happy path', () => {
  it('[PASS] returns unit with residents list when found', async () => {
    const unit = {
      unit_id: 1, unit_number: 'A-101', unit_type: '2BHK',
      occupancy_status: 'OWNER_OCCUPIED', block_name: 'Block A',
      residents: [
        { id: 'r-1', full_name: 'Alice', resident_type: 'OWNER', is_active: true },
      ],
    };
    mockRepo.findByIdWithResidents.mockResolvedValue(unit);

    const service = getUnitsByIdService(mockFastify);
    const result  = await service({ params: { id: 1 }, logTrace: 'tr-1' });

    expect(result).toMatchObject({ unit_id: 1, unit_number: 'A-101' });
    expect(result.residents).toHaveLength(1);
    expect(mockRepo.findByIdWithResidents).toHaveBeenCalledTimes(1);
    expect(mockRepo.findByIdWithResidents).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 })
    );
  });

  it('[PASS] returns unit with empty residents array when vacant', async () => {
    const unit = {
      unit_id: 2, unit_number: 'B-201', occupancy_status: 'VACANT', residents: [],
    };
    mockRepo.findByIdWithResidents.mockResolvedValue(unit);

    const service = getUnitsByIdService(mockFastify);
    const result  = await service({ params: { id: 2 }, logTrace: 'tr-2' });

    expect(result.residents).toEqual([]);
    expect(result.occupancy_status).toBe('VACANT');
  });

  it('[PASS] returns unit with multiple residents (owner + tenant)', async () => {
    const unit = {
      unit_id: 3, unit_number: 'C-301',
      residents: [
        { id: 'r-owner', full_name: 'Alice', resident_type: 'OWNER' },
        { id: 'r-tenant', full_name: 'Bob', resident_type: 'TENANT' },
      ],
    };
    mockRepo.findByIdWithResidents.mockResolvedValue(unit);

    const service = getUnitsByIdService(mockFastify);
    const result  = await service({ params: { id: 3 }, logTrace: 'tr-3' });

    expect(result.residents).toHaveLength(2);
  });
});

describe('getUnitsByIdService — not found / errors', () => {
  it('[FAIL] throws 404 when unit not found (null)', async () => {
    mockRepo.findByIdWithResidents.mockResolvedValue(null);

    const service = getUnitsByIdService(mockFastify);
    await expect(
      service({ params: { id: 9999 }, logTrace: 'tr-404' })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.findByIdWithResidents).toHaveBeenCalledTimes(1);
  });

  it('[FAIL] throws 404 when unit not found (undefined)', async () => {
    mockRepo.findByIdWithResidents.mockResolvedValue(undefined);

    const service = getUnitsByIdService(mockFastify);
    await expect(
      service({ params: { id: 9999 }, logTrace: 'tr-undef' })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it('[FAIL] propagates database error', async () => {
    mockRepo.findByIdWithResidents.mockRejectedValue(new Error('DB offline'));

    const service = getUnitsByIdService(mockFastify);
    await expect(
      service({ params: { id: 1 }, logTrace: 'tr-dberr' })
    ).rejects.toThrow('DB offline');
  });
});

describe('getUnitsByIdService — existing test bug documentation', () => {
  it('[FAIL-DOC] existing getById.test.js mocks findById (WRONG) not findByIdWithResidents', () => {
    // The existing test file at units/__tests__/getById.test.js:
    //   const mockRepo = { findById: jest.fn() };
    // But the service calls: findByIdWithResidents.call(knex, { id, logTrace })
    // Result: findByIdWithResidents is undefined → TypeError at runtime
    // Both tests in the existing file FAIL.
    expect(true).toBe(true); // documentation-only assertion
  });
});
