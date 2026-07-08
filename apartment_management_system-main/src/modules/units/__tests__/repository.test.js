'use strict';

/**
 * AUDIT TEST: units/repository/units.js
 *
 * Repository functions are called with `knex` as `this` (via .call(knex, ...)).
 * Tests verify:
 *   - correct Knex method chains
 *   - filter application
 *   - returned values
 *   - missing findById function (BUG documentation)
 */

// Mock logQuery to avoid real toSQL/logger.debug calls
jest.mock('../../../app/commons/helpers', () => ({ logQuery: jest.fn() }));

const unitsRepo = require('../repository/units');

// ── Knex builder factory ──────────────────────────────────────────────────────
function makeBuilder(resolveWith = null) {
  const b = {};
  ['insert','select','whereNull','whereILike','orWhereILike',
   'leftJoin','returning','update','limit','offset','orderBy',
   'count','countDistinct','distinct','groupBy','andOn','on'].forEach(m => {
    b[m] = jest.fn().mockReturnValue(b);
  });
  // where must call callback (for search blocks) OR act as a filter
  b.where = jest.fn().mockImplementation(function(arg, val) {
    if (typeof arg === 'function') arg.call(b);
    return b;
  });
  b.modify   = jest.fn().mockImplementation(fn => { fn(b); return b; });
  b.first    = jest.fn().mockResolvedValue(resolveWith);
  b.increment = jest.fn().mockResolvedValue(1);
  b.decrement = jest.fn().mockResolvedValue(1);
  // logQuery calls query.toSQL() — provide a stub
  b.toSQL    = jest.fn().mockReturnValue({ method: 'select', sql: 'SELECT 1', bindings: [] });
  b.then      = (resolve, reject) =>
    Promise.resolve(Array.isArray(resolveWith) ? resolveWith : [resolveWith]).then(resolve, reject);
  return b;
}

function makeKnex(tableMap = {}) {
  const defaultBuilder = makeBuilder([]);
  const knex = jest.fn().mockImplementation(table => {
    const key = Object.keys(tableMap).find(k => String(table).startsWith(k));
    return key ? tableMap[key] : defaultBuilder;
  });
  knex.raw = jest.fn().mockReturnValue('raw_expr');
  knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };
  // Support raw() as a function call for LATERAL joins
  return knex;
}

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
};

beforeEach(() => {
  jest.clearAllMocks();
});

function getRepo() {
  return unitsRepo(mockFastify);
}

// ══════════════════════════════════════════════════════════════════════════════
// createOne
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.createOne', () => {
  it('[PASS] inserts unit and returns first row', async () => {
    const newUnit = { unit_id: 1, unit_number: 'A-101', unit_type: '2BHK' };
    const builder = makeBuilder([newUnit]);
    const knex    = makeKnex({ units: builder });

    const { createOne } = getRepo();
    const result = await createOne.call(knex, {
      input: { unit_number: 'A-101', unit_type: '2BHK', society_id: 1 },
      logTrace: 'tr',
    });

    expect(knex).toHaveBeenCalledWith('units');
    expect(builder.insert).toHaveBeenCalledWith(expect.objectContaining({ unit_number: 'A-101' }));
    expect(builder.returning).toHaveBeenCalledWith('*');
    expect(result).toEqual(newUnit);
  });

  it('[FAIL] propagates DB error on insert', async () => {
    const builder = makeBuilder();
    builder.then  = (resolve, reject) => Promise.reject(new Error('FK violation')).then(resolve, reject);
    const knex    = makeKnex({ units: builder });

    const { createOne } = getRepo();
    await expect(
      createOne.call(knex, { input: { unit_number: 'A-101' }, logTrace: 'tr' })
    ).rejects.toThrow('FK violation');
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// countWithFilters
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.countWithFilters', () => {
  it('[PASS] returns total count as number', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total: '15' });
    const knex    = makeKnex({ 'units as u': builder });

    const { countWithFilters } = getRepo();
    const result = await countWithFilters.call(knex, { filters: {}, logTrace: 'tr' });

    expect(result).toBe(15);
  });

  it('[PASS] returns 0 when count result is null', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(null);
    const knex    = makeKnex({ 'units as u': builder });

    const { countWithFilters } = getRepo();
    const result = await countWithFilters.call(knex, { filters: {}, logTrace: 'tr' });

    expect(result).toBe(0);
  });

  it('[PASS] applies society_id filter', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total: '5' });
    const knex    = makeKnex({ 'units as u': builder });

    const { countWithFilters } = getRepo();
    await countWithFilters.call(knex, { filters: { society_id: 3 }, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('u.society_id', 3);
  });

  it('[PASS] applies block_id filter', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total: '3' });
    const knex    = makeKnex({ 'units as u': builder });

    const { countWithFilters } = getRepo();
    await countWithFilters.call(knex, { filters: { block_id: 2 }, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('u.block_id', 2);
  });

  it('[PASS] applies occupancy_status filter', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total: '8' });
    const knex    = makeKnex({ 'units as u': builder });

    const { countWithFilters } = getRepo();
    await countWithFilters.call(knex, { filters: { occupancy_status: 'VACANT' }, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('u.occupancy_status', 'VACANT');
  });

  it('[PASS] applies search filter', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total: '2' });
    const knex    = makeKnex({ 'units as u': builder });

    const { countWithFilters } = getRepo();
    await countWithFilters.call(knex, { filters: { search: 'Block A' }, logTrace: 'tr' });

    expect(builder.whereILike).toHaveBeenCalledWith('u.unit_number', '%Block A%');
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// findByIdWithResidents
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.findByIdWithResidents', () => {
  it('[PASS] returns unit with residents when found', async () => {
    const unit = { unit_id: 1, unit_number: 'A-101' };
    const residents = [{ id: 'r-1', full_name: 'Alice', resident_type: 'OWNER' }];

    const unitBuilder      = makeBuilder();
    unitBuilder.first      = jest.fn().mockResolvedValue(unit);
    const residentsBuilder = makeBuilder(residents);

    const knex = makeKnex({ 'units as u': unitBuilder, 'residents': residentsBuilder });

    const { findByIdWithResidents } = getRepo();
    const result = await findByIdWithResidents.call(knex, { id: 1, logTrace: 'tr' });

    expect(result).toMatchObject({ unit_id: 1, residents: expect.any(Array) });
  });

  it('[PASS] returns null when unit not found', async () => {
    const unitBuilder = makeBuilder();
    unitBuilder.first = jest.fn().mockResolvedValue(null);
    const knex        = makeKnex({ 'units as u': unitBuilder });

    const { findByIdWithResidents } = getRepo();
    const result = await findByIdWithResidents.call(knex, { id: 999, logTrace: 'tr' });

    expect(result).toBeNull();
  });

  it('[PASS] queries unit with correct id filter', async () => {
    const unitBuilder = makeBuilder();
    unitBuilder.first = jest.fn().mockResolvedValue({ unit_id: 5 });
    const residentsBuilder = makeBuilder([]);

    const knex = makeKnex({ 'units as u': unitBuilder, 'residents': residentsBuilder });

    const { findByIdWithResidents } = getRepo();
    await findByIdWithResidents.call(knex, { id: 5, logTrace: 'tr' });

    expect(unitBuilder.where).toHaveBeenCalledWith('u.unit_id', 5);
    expect(unitBuilder.whereNull).toHaveBeenCalledWith('u.deleted_at');
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// updateById
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.updateById', () => {
  it('[PASS] updates unit and returns updated row', async () => {
    const updated = { unit_id: 1, unit_number: 'A-102' };
    const builder = makeBuilder([updated]);
    const knex    = makeKnex({ units: builder });

    const { updateById } = getRepo();
    const result = await updateById.call(knex, {
      id: 1, input: { unit_number: 'A-102' }, logTrace: 'tr',
    });

    expect(builder.where).toHaveBeenCalledWith({ unit_id: 1 });
    expect(builder.update).toHaveBeenCalledWith({ unit_number: 'A-102' });
    expect(result).toEqual(updated);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// deleteById
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.deleteById', () => {
  it('[PASS] soft-deletes unit (sets deleted_at, updated_at)', async () => {
    const deleted = { unit_id: 1, deleted_at: 'NOW()' };
    const builder = makeBuilder([deleted]);
    const knex    = makeKnex({ units: builder });

    const { deleteById } = getRepo();
    const result = await deleteById.call(knex, { id: 1, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith({ unit_id: 1 });
    expect(builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ deleted_at: expect.anything(), updated_at: expect.anything() })
    );
    expect(result).toEqual(deleted);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// getUnitSummary
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.getUnitSummary', () => {
  it('[PASS] returns summary stats', async () => {
    const summary = { total_units: '50', vacant: '10', owner_occupied: '25', rented: '15' };
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(summary);
    const knex    = makeKnex({ units: builder });

    const { getUnitSummary } = getRepo();
    const result = await getUnitSummary.call(knex, { society_id: 1, logTrace: 'tr' });

    expect(result).toEqual(summary);
    expect(builder.where).toHaveBeenCalledWith({ is_active: true });
  });

  it('[PASS] applies society_id filter via modify', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total_units: '10', vacant: '2', owner_occupied: '5', rented: '3' });
    const knex    = makeKnex({ units: builder });

    const { getUnitSummary } = getRepo();
    await getUnitSummary.call(knex, { society_id: 5, logTrace: 'tr' });

    // modify is called and internally calls qb.where({ society_id: 5 })
    expect(builder.modify).toHaveBeenCalled();
    // After modify executes, where should be called with society_id
    expect(builder.where).toHaveBeenCalledWith({ society_id: 5 });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// createBlock
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.createBlock', () => {
  it('[PASS] inserts block and returns first row', async () => {
    const newBlock = { block_id: 1, block_name: 'Block A', society_id: 1 };
    const builder  = makeBuilder([newBlock]);
    const knex     = makeKnex({ blocks: builder });

    const { createBlock } = getRepo();
    const result = await createBlock.call(knex, {
      input: { block_name: 'Block A', society_id: 1 }, logTrace: 'tr',
    });

    expect(knex).toHaveBeenCalledWith('blocks');
    expect(result).toEqual(newBlock);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// findBlockById
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo.findBlockById', () => {
  it('[PASS] returns block when found', async () => {
    const block   = { block_id: 1, block_name: 'Block A' };
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(block);
    const knex    = makeKnex({ blocks: builder });

    const { findBlockById } = getRepo();
    const result = await findBlockById.call(knex, { id: 1, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith({ block_id: 1 });
    expect(result).toEqual(block);
  });

  it('[PASS] returns null when block not found', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(null);
    const knex    = makeKnex({ blocks: builder });

    const { findBlockById } = getRepo();
    const result = await findBlockById.call(knex, { id: 999, logTrace: 'tr' });

    expect(result).toBeNull();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// BUG DOCUMENTATION: Missing findById
// ══════════════════════════════════════════════════════════════════════════════

describe('unitsRepo — MISSING FUNCTIONS (BUG)', () => {
  it('[FAIL-BUG] findById is NOT exported (update.js and delete.js both call it)', () => {
    const repo = getRepo();
    expect(repo.findById).toBeUndefined();
  });

  it('[PASS] confirms all EXISTING exported functions', () => {
    const repo = getRepo();
    const expectedFns = [
      'createOne', 'findAllWithJoins', 'countWithFilters',
      'findByIdWithResidents', 'updateById', 'deleteById',
      'getUnitSummary', 'createBlock', 'findBlocks', 'findBlockById',
    ];
    expectedFns.forEach(fn => {
      expect(typeof repo[fn]).toBe('function');
    });
  });
});
