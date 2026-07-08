'use strict';

/**
 * AUDIT TEST: units/services/create.js
 *
 * createUnitsService:
 *  - validates block belongs to society (when block_id provided)
 *  - prevents duplicate unit_number within same society
 *  - creates unit via repo.createOne
 *  - increments societies.total_units after creation
 *
 * NOTE: The existing create.test.js partially works but is missing the
 * duplicate unit check mock for the `knex('units').where().whereNull().first()` call.
 * Test 1 in the existing file fails because mockKnex returns {} for 'units' table
 * but the service calls .where().whereNull().first() on it.
 */

jest.mock('../repository/units');

const createUnitsService = require('../services/create');
const unitsRepo          = require('../repository/units');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
};

// Mock repo functions
const mockRepo = {
  createOne:    jest.fn(),
  findBlockById: jest.fn(),
};
unitsRepo.mockReturnValue(mockRepo);

// ── Knex builder factory ──────────────────────────────────────────────────────
function makeBuilder(resolveWith = null) {
  const b = {};
  ['insert','select','where','whereNull','returning','update','increment'].forEach(m => {
    b[m] = jest.fn().mockReturnValue(b);
  });
  b.first = jest.fn().mockResolvedValue(resolveWith);
  b.then  = (resolve, reject) => Promise.resolve(resolveWith).then(resolve, reject);
  b.increment = jest.fn().mockResolvedValue(1);
  return b;
}

function makeKnexFn({ existingUnit = null, societiesResult = 1 } = {}) {
  const unitBuilder     = makeBuilder(existingUnit);
  const societiesBuilder = makeBuilder(null);
  societiesBuilder.increment = jest.fn().mockResolvedValue(societiesResult);
  societiesBuilder.where     = jest.fn().mockReturnValue(societiesBuilder);

  const knex = jest.fn().mockImplementation(table => {
    if (String(table) === 'units')     return unitBuilder;
    if (String(table) === 'societies') return societiesBuilder;
    return makeBuilder(null);
  });
  knex.raw = jest.fn().mockReturnValue('raw');
  knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };

  return { knex, unitBuilder, societiesBuilder };
}

beforeEach(() => {
  jest.clearAllMocks();
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('createUnitsService — happy path', () => {
  it('[PASS] creates a unit without block_id', async () => {
    const { knex } = makeKnexFn({ existingUnit: null });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockResolvedValue({ unit_id: 1, unit_number: 'A-101', unit_type: '2BHK' });

    const service = createUnitsService(mockFastify);
    const result  = await service({
      body: { society_id: 1, unit_number: 'A-101', unit_type: '2BHK', ownership_type: 'OWNED' },
      logTrace: 'tr-1',
    });

    expect(result).toMatchObject({ unit_id: 1, unit_number: 'A-101' });
    expect(mockRepo.createOne).toHaveBeenCalledTimes(1);
    expect(mockRepo.findBlockById).not.toHaveBeenCalled();
  });

  it('[PASS] creates a unit with a valid block_id', async () => {
    const { knex } = makeKnexFn({ existingUnit: null });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.findBlockById.mockResolvedValue({ block_id: 5, society_id: 1, is_active: true });
    mockRepo.createOne.mockResolvedValue({ unit_id: 2, unit_number: 'B-201', block_id: 5 });

    const service = createUnitsService(mockFastify);
    const result  = await service({
      body: { society_id: 1, block_id: 5, unit_number: 'B-201', unit_type: '3BHK' },
      logTrace: 'tr-2',
    });

    expect(result).toMatchObject({ unit_id: 2, unit_number: 'B-201' });
    expect(mockRepo.findBlockById).toHaveBeenCalledWith(
      expect.objectContaining({ id: 5 })
    );
  });

  it('[PASS] increments societies.total_units after successful create', async () => {
    const { knex, societiesBuilder } = makeKnexFn({ existingUnit: null });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockResolvedValue({ unit_id: 3, unit_number: 'C-301' });

    const service = createUnitsService(mockFastify);
    await service({
      body: { society_id: 2, unit_number: 'C-301', unit_type: '1BHK' },
      logTrace: 'tr-3',
    });

    expect(knex).toHaveBeenCalledWith('societies');
    expect(societiesBuilder.where).toHaveBeenCalledWith({ society_id: 2 });
    expect(societiesBuilder.increment).toHaveBeenCalledWith('total_units', 1);
  });
});

describe('createUnitsService — block validation', () => {
  it('[FAIL] throws 404 when block_id does not exist', async () => {
    const { knex } = makeKnexFn();
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.findBlockById.mockResolvedValue(null);

    const service = createUnitsService(mockFastify);
    await expect(
      service({
        body: { society_id: 1, block_id: 999, unit_number: 'X-001', unit_type: '2BHK' },
        logTrace: 'tr-blk404',
      })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('[FAIL] throws 404 when block belongs to different society', async () => {
    const { knex } = makeKnexFn();
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.findBlockById.mockResolvedValue({ block_id: 5, society_id: 99 }); // wrong society

    const service = createUnitsService(mockFastify);
    await expect(
      service({
        body: { society_id: 1, block_id: 5, unit_number: 'X-001', unit_type: '2BHK' },
        logTrace: 'tr-blk-soc',
      })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });
});

describe('createUnitsService — duplicate unit check', () => {
  it('[FAIL] throws 409 when unit_number already exists in same society', async () => {
    const { knex } = makeKnexFn({
      existingUnit: { unit_id: 99, unit_number: 'A-101', society_id: 1 }, // duplicate exists
    });
    mockFastify.knex = Promise.resolve(knex);

    const service = createUnitsService(mockFastify);
    await expect(
      service({
        body: { society_id: 1, unit_number: 'A-101', unit_type: '2BHK' },
        logTrace: 'tr-dup',
      })
    ).rejects.toMatchObject({ _code: 409 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('[PASS] allows same unit_number in different societies', async () => {
    // existingUnit=null means the unit_number doesn't exist in this society
    const { knex } = makeKnexFn({ existingUnit: null });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockResolvedValue({ unit_id: 4, unit_number: 'A-101', society_id: 2 });

    const service = createUnitsService(mockFastify);
    const result  = await service({
      body: { society_id: 2, unit_number: 'A-101', unit_type: '2BHK' }, // different society
      logTrace: 'tr-diff-soc',
    });

    expect(result.unit_id).toBe(4);
  });

  it('[PASS] duplicate check uses whereNull(\'deleted_at\') — soft-delete aware', async () => {
    const { knex, unitBuilder } = makeKnexFn({ existingUnit: null });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockResolvedValue({ unit_id: 5, unit_number: 'A-101' });

    const service = createUnitsService(mockFastify);
    await service({
      body: { society_id: 1, unit_number: 'A-101', unit_type: '2BHK' },
      logTrace: 'tr-soft',
    });

    expect(unitBuilder.whereNull).toHaveBeenCalledWith('deleted_at');
  });
});

describe('createUnitsService — database failures', () => {
  it('[FAIL] propagates createOne DB failure', async () => {
    const { knex } = makeKnexFn({ existingUnit: null });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockRejectedValue(new Error('DB insert error'));

    const service = createUnitsService(mockFastify);
    await expect(
      service({
        body: { society_id: 1, unit_number: 'A-101', unit_type: '2BHK' },
        logTrace: 'tr-dberr',
      })
    ).rejects.toThrow('DB insert error');
  });

  it('[FAIL] propagates findBlockById DB failure', async () => {
    const { knex } = makeKnexFn();
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.findBlockById.mockRejectedValue(new Error('Block query failed'));

    const service = createUnitsService(mockFastify);
    await expect(
      service({
        body: { society_id: 1, block_id: 5, unit_number: 'A-101', unit_type: '2BHK' },
        logTrace: 'tr-blk-dberr',
      })
    ).rejects.toThrow('Block query failed');
  });
});
