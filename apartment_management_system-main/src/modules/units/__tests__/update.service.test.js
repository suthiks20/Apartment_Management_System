'use strict';

/**
 * AUDIT TEST: units/services/update.js + units/services/delete.js
 *
 * ══════════════════════════════════════════════════════════════════════════════
 * HIGH-RISK BUG — units/services/update.js:
 *   Line 5: const { findById, updateById } = unitsRepo(fastify);
 *
 *   BUT the repository (repository/units.js) does NOT export `findById`.
 *   The correct function is `findByIdWithResidents`.
 *
 *   Result: every update call throws:
 *     TypeError: findById is not a function
 *
 * HIGH-RISK BUG — units/services/delete.js:
 *   Same issue: uses `findById` instead of `findByIdWithResidents`
 *   Result: every delete call throws:
 *     TypeError: findById is not a function
 * ══════════════════════════════════════════════════════════════════════════════
 */

jest.mock('../repository/units');

const updateUnitsService = require('../services/update');
const deleteUnitsService = require('../services/delete');
const unitsRepo          = require('../repository/units');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
};

beforeEach(() => {
  jest.clearAllMocks();
  mockFastify.knex = Promise.resolve({});
});

// ══════════════════════════════════════════════════════════════════════════════
// UPDATE SERVICE — BUG DOCUMENTATION
// ══════════════════════════════════════════════════════════════════════════════

describe('updateUnitsService — HIGH-RISK BUG: findById does not exist', () => {
  it('[FAIL-BUG] throws TypeError because findById is not in the repository', async () => {
    // Simulate the REAL repo (without findById)
    const incompleteRepo = {
      // findById — MISSING (should be findByIdWithResidents)
      updateById: jest.fn().mockResolvedValue({ unit_id: 1, unit_number: 'A-101' }),
    };
    unitsRepo.mockReturnValue(incompleteRepo);

    const service = updateUnitsService(mockFastify);

    await expect(
      service({ params: { id: 1 }, body: { unit_number: 'A-102' }, logTrace: 'tr-bug' })
    ).rejects.toThrow(TypeError);
  });

  it('[FAIL-BUG] TypeError message confirms undefined property access on missing findById', async () => {
    const incompleteRepo = { updateById: jest.fn() };
    unitsRepo.mockReturnValue(incompleteRepo);

    const service = updateUnitsService(mockFastify);

    try {
      await service({ params: { id: 1 }, body: { unit_number: 'A-102' }, logTrace: 'tr-bug2' });
      fail('Expected TypeError was not thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(TypeError);
      // Node throws "Cannot read properties of undefined (reading 'call')"
      // because findById is undefined and the service calls findById.call(knex, ...)
      expect(err.message).toMatch(/undefined/);
    }
  });

  it('[PASS] works correctly when findById is properly mocked (documenting intended behavior)', async () => {
    // When the bug is fixed (findById renamed to findByIdWithResidents),
    // the update flow should work like this:
    const fullMockRepo = {
      findById:  jest.fn().mockResolvedValue({ unit_id: 1, unit_number: 'A-101', society_id: 1 }),
      updateById: jest.fn().mockResolvedValue({ unit_id: 1, unit_number: 'A-102' }),
    };
    unitsRepo.mockReturnValue(fullMockRepo);

    const service = updateUnitsService(mockFastify);
    const result  = await service({
      params: { id: 1 }, body: { unit_number: 'A-102' }, logTrace: 'tr-mocked',
    });

    expect(result).toMatchObject({ unit_id: 1, unit_number: 'A-102' });
    expect(fullMockRepo.findById).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
    expect(fullMockRepo.updateById).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, input: expect.objectContaining({ unit_number: 'A-102' }) })
    );
  });

  it('[FAIL-DOC] throws 404 when unit not found (intended behavior, blocked by bug)', async () => {
    const fullMockRepo = {
      findById:  jest.fn().mockResolvedValue(null), // not found
      updateById: jest.fn(),
    };
    unitsRepo.mockReturnValue(fullMockRepo);

    const service = updateUnitsService(mockFastify);
    await expect(
      service({ params: { id: 999 }, body: { unit_number: 'X-001' }, logTrace: 'tr-404' })
    ).rejects.toMatchObject({ _code: 404 });
    expect(fullMockRepo.updateById).not.toHaveBeenCalled();
  });

  it('[PASS] strips society_id from update payload', async () => {
    const fullMockRepo = {
      findById:  jest.fn().mockResolvedValue({ unit_id: 1, society_id: 1 }),
      updateById: jest.fn().mockImplementation(({ input }) => Promise.resolve(input)),
    };
    unitsRepo.mockReturnValue(fullMockRepo);

    const service = updateUnitsService(mockFastify);
    await service({
      params: { id: 1 },
      body:   { unit_number: 'A-102', society_id: 99 }, // society_id should be stripped
      logTrace: 'tr-strip',
    });

    const callInput = fullMockRepo.updateById.mock.calls[0][0].input;
    expect(callInput.society_id).toBeUndefined();
    expect(callInput.unit_number).toBe('A-102');
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// DELETE SERVICE — BUG DOCUMENTATION
// ══════════════════════════════════════════════════════════════════════════════

describe('deleteUnitsService — HIGH-RISK BUG: findById does not exist', () => {
  it('[FAIL-BUG] deleteUnitsService throws TypeError because findById is not in the repository', async () => {
    const incompleteRepo = {
      // findById — MISSING
      deleteById: jest.fn().mockResolvedValue({ unit_id: 1 }),
    };
    unitsRepo.mockReturnValue(incompleteRepo);

    const { knex: mockKnex } = (() => {
      const societiesBuilder = { where: jest.fn().mockReturnThis(), decrement: jest.fn().mockResolvedValue(1) };
      const knex = jest.fn().mockImplementation(() => societiesBuilder);
      knex.fn = { now: jest.fn() };
      return { knex };
    })();
    mockFastify.knex = Promise.resolve(mockKnex);

    const service = deleteUnitsService(mockFastify);
    await expect(
      service({ params: { id: 1 }, logTrace: 'tr-del-bug' })
    ).rejects.toThrow(TypeError);
  });

  it('[PASS] works when findById is properly mocked (documents intended behavior)', async () => {
    const societiesBuilder = {
      where: jest.fn().mockReturnThis(),
      decrement: jest.fn().mockResolvedValue(1),
    };
    const mockKnex = jest.fn().mockReturnValue(societiesBuilder);
    mockKnex.fn = { now: jest.fn().mockReturnValue('NOW()') };
    mockFastify.knex = Promise.resolve(mockKnex);

    const fullMockRepo = {
      findById:  jest.fn().mockResolvedValue({ unit_id: 1, society_id: 2 }),
      deleteById: jest.fn().mockResolvedValue({ unit_id: 1, deleted_at: 'NOW()' }),
    };
    unitsRepo.mockReturnValue(fullMockRepo);

    const service = deleteUnitsService(mockFastify);
    const result  = await service({ params: { id: 1 }, logTrace: 'tr-del-ok' });

    expect(result).toMatchObject({ unit_id: 1 });
    expect(fullMockRepo.deleteById).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
    // Verify societies.total_units is decremented
    expect(mockKnex).toHaveBeenCalledWith('societies');
    expect(societiesBuilder.decrement).toHaveBeenCalledWith('total_units', 1);
  });

  it('[FAIL-DOC] throws 404 when unit not found (intended behavior, blocked by bug)', async () => {
    const fullMockRepo = {
      findById:  jest.fn().mockResolvedValue(null),
      deleteById: jest.fn(),
    };
    unitsRepo.mockReturnValue(fullMockRepo);

    const service = deleteUnitsService(mockFastify);
    await expect(
      service({ params: { id: 999 }, logTrace: 'tr-del-404' })
    ).rejects.toMatchObject({ _code: 404 });
    expect(fullMockRepo.deleteById).not.toHaveBeenCalled();
  });

  it('[PASS] does not decrement total_units when society_id is missing', async () => {
    const mockKnex = jest.fn();
    mockFastify.knex = Promise.resolve(mockKnex);

    const fullMockRepo = {
      findById:  jest.fn().mockResolvedValue({ unit_id: 1, society_id: null }), // no society
      deleteById: jest.fn().mockResolvedValue({ unit_id: 1 }),
    };
    unitsRepo.mockReturnValue(fullMockRepo);

    const service = deleteUnitsService(mockFastify);
    const result  = await service({ params: { id: 1 }, logTrace: 'tr-no-soc' });

    expect(result).toMatchObject({ unit_id: 1 });
    // knex('societies') should NOT have been called
    expect(mockKnex).not.toHaveBeenCalledWith('societies');
  });
});
