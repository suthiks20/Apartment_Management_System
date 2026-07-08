'use strict';

/**
 * AUDIT TEST: residents/services/delete.js
 *
 * ══════════════════════════════════════════════════════════════════════════════
 * HIGH-RISK BUG DOCUMENTED:
 *   delete.js line 5 destructures:
 *     { findByIdWithJoins, softDeleteById, softDeleteVehiclesByResident, softDeletePetsByResident }
 *   from residentsRepo(fastify).
 *
 *   BUT the repository (repository/residents.js) does NOT export:
 *     - softDeleteVehiclesByResident
 *     - softDeletePetsByResident
 *
 *   The service will throw TypeError: "softDeleteVehiclesByResident is not a function"
 *   on EVERY delete attempt, even when the resident is found.
 *
 *   Additionally the service uses `findByIdWithJoins` (correct), not `findById`
 *   (which the existing delete.test.js incorrectly mocks).
 * ══════════════════════════════════════════════════════════════════════════════
 */

jest.mock('../repository/residents');

const deleteResidentsService = require('../services/delete');
const residentsRepo           = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
};

const mockKnex = {};

beforeEach(() => {
  jest.clearAllMocks();
  mockFastify.knex = Promise.resolve(mockKnex);
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('deleteResidentsService — HIGH-RISK BUG: missing repo functions', () => {
  it('[FAIL-BUG] throws TypeError when softDeleteVehiclesByResident is not in repo', async () => {
    // Simulate the REAL repo (without the missing functions)
    const incompleteRepo = {
      findByIdWithJoins: jest.fn().mockResolvedValue({ id: 'uuid-1', is_active: true }),
      softDeleteById:    jest.fn().mockResolvedValue({ id: 'uuid-1', is_active: false }),
      // softDeleteVehiclesByResident — MISSING
      // softDeletePetsByResident — MISSING
    };
    residentsRepo.mockReturnValue(incompleteRepo);

    const service = deleteResidentsService(mockFastify);

    // The service destructures softDeleteVehiclesByResident which is undefined
    // Calling undefined() → TypeError
    await expect(
      service({ params: { id: 'uuid-1' }, logTrace: 'tr-bug' })
    ).rejects.toThrow(TypeError);
  });

  it('[FAIL-BUG] TypeError message confirms undefined property access (softDeleteVehiclesByResident is undefined)', async () => {
    const incompleteRepo = {
      findByIdWithJoins: jest.fn().mockResolvedValue({ id: 'uuid-1', is_active: true }),
      softDeleteById:    jest.fn().mockResolvedValue({ id: 'uuid-1', is_active: false }),
    };
    residentsRepo.mockReturnValue(incompleteRepo);

    const service = deleteResidentsService(mockFastify);

    try {
      await service({ params: { id: 'uuid-1' }, logTrace: 'tr-bug2' });
      fail('Expected TypeError was not thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(TypeError);
      // Node throws "Cannot read properties of undefined (reading 'call')"
      expect(err.message).toMatch(/undefined/);
    }
  });
});

describe('deleteResidentsService — not found scenarios', () => {
  it('[FAIL] throws 404 when resident does not exist', async () => {
    const mockRepo = {
      findByIdWithJoins:             jest.fn().mockResolvedValue(null),
      softDeleteById:                jest.fn(),
      softDeleteVehiclesByResident:  jest.fn(),
      softDeletePetsByResident:      jest.fn(),
    };
    residentsRepo.mockReturnValue(mockRepo);

    const service = deleteResidentsService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-nonexistent' }, logTrace: 'tr-404' })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.softDeleteById).not.toHaveBeenCalled();
  });

  it('[FAIL] throws 404 when findByIdWithJoins returns undefined', async () => {
    const mockRepo = {
      findByIdWithJoins:            jest.fn().mockResolvedValue(undefined),
      softDeleteById:               jest.fn(),
      softDeleteVehiclesByResident: jest.fn(),
      softDeletePetsByResident:     jest.fn(),
    };
    residentsRepo.mockReturnValue(mockRepo);

    const service = deleteResidentsService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-undefined' }, logTrace: 'tr-undef' })
    ).rejects.toMatchObject({ _code: 404 });
  });
});

describe('deleteResidentsService — happy path (with full mock repo)', () => {
  it('[PASS] soft-deletes resident and calls vehicle/pet cleanup when repo is complete', async () => {
    // With all functions mocked, the service should work correctly
    const fullMockRepo = {
      findByIdWithJoins:            jest.fn().mockResolvedValue({ id: 'uuid-ok', is_active: true }),
      softDeleteById:               jest.fn().mockResolvedValue({ id: 'uuid-ok', is_active: false }),
      softDeleteVehiclesByResident: jest.fn().mockResolvedValue(1),
      softDeletePetsByResident:     jest.fn().mockResolvedValue(1),
    };
    residentsRepo.mockReturnValue(fullMockRepo);

    const service = deleteResidentsService(mockFastify);
    const result  = await service({ params: { id: 'uuid-ok' }, logTrace: 'tr-ok' });

    expect(result).toMatchObject({ id: 'uuid-ok', is_active: false });
    expect(fullMockRepo.softDeleteVehiclesByResident).toHaveBeenCalledWith(
      expect.objectContaining({ resident_id: 'uuid-ok' })
    );
    expect(fullMockRepo.softDeletePetsByResident).toHaveBeenCalledWith(
      expect.objectContaining({ resident_id: 'uuid-ok' })
    );
  });
});

describe('deleteResidentsService — existing test bug documentation', () => {
  it('[FAIL-DOC] existing delete.test.js mocks findById (wrong) and checks is_active guard (not in service)', () => {
    // Document three issues in the existing delete.test.js:
    // 1. Mocks `findById` but service uses `findByIdWithJoins`
    // 2. Tests "throws 404 when resident already inactive" — but service doesn't check is_active
    //    (it only checks if resident not found at all)
    // 3. The happy path test passes because softDeleteVehiclesByResident etc. are in the mock
    //    but not in the real repo — so the test is testing against a fictional interface

    // This is a documentation-only test, always passes
    expect(true).toBe(true);
  });
});
