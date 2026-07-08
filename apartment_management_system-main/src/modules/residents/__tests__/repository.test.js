'use strict';

/**
 * AUDIT TEST: residents/repository/residents.js
 *
 * Repository functions are called with `knex` as `this` (via .call(knex, ...)).
 * Tests verify:
 *   - correct Knex method chains
 *   - returned values
 *   - filter application
 *   - missing functions (BUG documentation)
 */

// Mock logQuery to avoid real toSQL/logger.debug calls
jest.mock('../../../app/commons/helpers', () => ({ logQuery: jest.fn() }));
// Also mock the commons/helpers used by the repo for recomputeUnitOccupancy
jest.mock('../../commons/helpers', () => ({ recomputeUnitOccupancy: jest.fn().mockResolvedValue(undefined) }));

const residentsRepo = require('../repository/residents');

// ── Knex builder factory ──────────────────────────────────────────────────────
function makeBuilder(resolveWith = null) {
  const b = {};
  ['insert','select','whereNull','whereILike','orWhereILike',
   'leftJoin','returning','update','limit','offset','orderBy',
   'count','countDistinct','distinct','groupBy','sum','andOn','on'].forEach(m => {
    b[m] = jest.fn().mockReturnValue(b);
  });
  // where must call the callback (for search blocks) OR act as a filter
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
  // Awaitable as array result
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
  return knex;
}

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
};

beforeEach(() => {
  jest.clearAllMocks();
});

// ── Get repo instance ─────────────────────────────────────────────────────────
function getRepo() {
  return residentsRepo(mockFastify);
}

// ══════════════════════════════════════════════════════════════════════════════
// createOne
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.createOne', () => {
  it('[PASS] inserts resident and returns first row', async () => {
    const newResident = { resident_id: 'uuid-1', full_name: 'Alice', resident_type: 'OWNER' };
    const builder     = makeBuilder([newResident]);
    const knex        = makeKnex({ residents: builder });

    const { createOne } = getRepo();
    const result = await createOne.call(knex, { input: { full_name: 'Alice', resident_type: 'OWNER' }, logTrace: 'tr' });

    expect(knex).toHaveBeenCalledWith('residents');
    expect(builder.returning).toHaveBeenCalledWith('*');
    expect(builder.insert).toHaveBeenCalledWith({ full_name: 'Alice', resident_type: 'OWNER' });
    expect(result).toEqual(newResident);
  });

  it('[FAIL] propagates DB error', async () => {
    const builder = makeBuilder();
    builder.then = (resolve, reject) => Promise.reject(new Error('Unique violation')).then(resolve, reject);
    const knex = makeKnex({ residents: builder });

    const { createOne } = getRepo();
    await expect(
      createOne.call(knex, { input: { full_name: 'X' }, logTrace: 'tr' })
    ).rejects.toThrow('Unique violation');
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// findAllWithJoins
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.findAllWithJoins', () => {
  it('[PASS] returns list of residents with joins', async () => {
    const rows    = [{ id: 'r1', full_name: 'Alice' }, { id: 'r2', full_name: 'Bob' }];
    const builder = makeBuilder(rows);
    const knex    = makeKnex({ 'residents as r': builder });

    const { findAllWithJoins } = getRepo();
    const result = await findAllWithJoins.call(knex, { filters: {}, limit: 100, offset: 0, logTrace: 'tr' });

    expect(result).toEqual(rows);
    expect(builder.leftJoin).toHaveBeenCalled();
    expect(builder.whereNull).toHaveBeenCalledWith('r.deleted_at');
    expect(builder.limit).toHaveBeenCalledWith(100);
    expect(builder.offset).toHaveBeenCalledWith(0);
  });

  it('[PASS] applies society_id filter', async () => {
    const builder = makeBuilder([]);
    const knex    = makeKnex({ 'residents as r': builder });

    const { findAllWithJoins } = getRepo();
    await findAllWithJoins.call(knex, { filters: { society_id: 5 }, limit: 100, offset: 0, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('r.society_id', 5);
  });

  it('[PASS] applies unit_id filter', async () => {
    const builder = makeBuilder([]);
    const knex    = makeKnex({ 'residents as r': builder });

    const { findAllWithJoins } = getRepo();
    await findAllWithJoins.call(knex, { filters: { unit_id: 7 }, limit: 100, offset: 0, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('r.unit_id', 7);
  });

  it('[PASS] applies resident_type filter', async () => {
    const builder = makeBuilder([]);
    const knex    = makeKnex({ 'residents as r': builder });

    const { findAllWithJoins } = getRepo();
    await findAllWithJoins.call(knex, { filters: { resident_type: 'OWNER' }, limit: 100, offset: 0, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('r.resident_type', 'OWNER');
  });

  it('[PASS] applies search via whereILike', async () => {
    const builder = makeBuilder([]);
    const knex    = makeKnex({ 'residents as r': builder });

    const { findAllWithJoins } = getRepo();
    await findAllWithJoins.call(knex, { filters: { search: 'Alice' }, limit: 100, offset: 0, logTrace: 'tr' });

    expect(builder.whereILike).toHaveBeenCalledWith('r.full_name', '%Alice%');
  });

  it('[PASS] returns empty array on empty result', async () => {
    const builder = makeBuilder([]);
    const knex    = makeKnex({ 'residents as r': builder });

    const { findAllWithJoins } = getRepo();
    const result = await findAllWithJoins.call(knex, { filters: {}, limit: 100, offset: 0, logTrace: 'tr' });

    expect(result).toEqual([]);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// countWithFilters
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.countWithFilters', () => {
  it('[PASS] returns total count as number', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total: '42' });
    const knex    = makeKnex({ 'residents as r': builder });

    const { countWithFilters } = getRepo();
    const result = await countWithFilters.call(knex, { filters: {}, logTrace: 'tr' });

    expect(result).toBe(42);
  });

  it('[PASS] returns 0 when count is null', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(null);
    const knex    = makeKnex({ 'residents as r': builder });

    const { countWithFilters } = getRepo();
    const result = await countWithFilters.call(knex, { filters: {}, logTrace: 'tr' });

    expect(result).toBe(0);
  });

  it('[PASS] applies society_id filter', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue({ total: '10' });
    const knex    = makeKnex({ 'residents as r': builder });

    const { countWithFilters } = getRepo();
    await countWithFilters.call(knex, { filters: { society_id: 3 }, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('r.society_id', 3);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// findByIdWithJoins
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.findByIdWithJoins', () => {
  it('[PASS] returns resident record with joined data', async () => {
    const resident = { id: 'uuid-1', full_name: 'Alice', unit_number: 'A-101' };
    const builder  = makeBuilder(resident);
    builder.first  = jest.fn().mockResolvedValue(resident);
    const knex     = makeKnex({ 'residents as r': builder });

    const { findByIdWithJoins } = getRepo();
    const result = await findByIdWithJoins.call(knex, { id: 'uuid-1', logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith('r.resident_id', 'uuid-1');
    expect(builder.whereNull).toHaveBeenCalledWith('r.deleted_at');
    expect(result).toEqual(resident);
  });

  it('[PASS] returns null/undefined when not found', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(null);
    const knex    = makeKnex({ 'residents as r': builder });

    const { findByIdWithJoins } = getRepo();
    const result = await findByIdWithJoins.call(knex, { id: 'not-found', logTrace: 'tr' });

    expect(result).toBeNull();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// updateById
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.updateById', () => {
  it('[PASS] updates resident and returns updated row', async () => {
    const updatedResident = { resident_id: 'uuid-1', full_name: 'Updated Name' };
    const residentBuilder = makeBuilder(updatedResident);
    residentBuilder.first = jest.fn().mockResolvedValue(null); // for the existing lookup
    residentBuilder.then  = (resolve, reject) =>
      Promise.resolve([updatedResident]).then(resolve, reject);

    const knex = makeKnex({ residents: residentBuilder });

    const { updateById } = getRepo();
    const result = await updateById.call(knex, { id: 'uuid-1', input: { full_name: 'Updated Name' }, logTrace: 'tr' });

    expect(residentBuilder.where).toHaveBeenCalled();
    expect(residentBuilder.update).toHaveBeenCalled();
    expect(result).toEqual(updatedResident);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// softDeleteById
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.softDeleteById', () => {
  it('[PASS] soft-deletes resident (sets is_active=false, deleted_at)', async () => {
    const deleted = { resident_id: 'uuid-1', is_active: false, deleted_at: '2024-01-01T00:00:00Z' };
    const builder = makeBuilder([deleted]);
    const knex    = makeKnex({ residents: builder });

    const { softDeleteById } = getRepo();
    const result = await softDeleteById.call(knex, { id: 'uuid-1', logTrace: 'tr' });

    expect(builder.update).toHaveBeenCalledWith(
      expect.objectContaining({ is_active: false })
    );
    expect(result).toEqual(deleted);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// checkActiveByType
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.checkActiveByType', () => {
  it('[PASS] returns existing resident when active type exists', async () => {
    const existing = { resident_id: 'owner-uuid', resident_type: 'OWNER', is_active: true };
    const builder  = makeBuilder();
    builder.first  = jest.fn().mockResolvedValue(existing);
    const knex     = makeKnex({ residents: builder });

    const { checkActiveByType } = getRepo();
    const result = await checkActiveByType.call(knex, { unit_id: 1, resident_type: 'OWNER', logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith({ unit_id: 1, resident_type: 'OWNER', is_active: true });
    expect(result).toEqual(existing);
  });

  it('[PASS] returns null when no active type exists', async () => {
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(null);
    const knex    = makeKnex({ residents: builder });

    const { checkActiveByType } = getRepo();
    const result = await checkActiveByType.call(knex, { unit_id: 1, resident_type: 'TENANT', logTrace: 'tr' });

    expect(result).toBeNull();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// getResidentSummary
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo.getResidentSummary', () => {
  it('[PASS] returns summary stats for a society', async () => {
    const summary = { total_active: '30', total_owners: '15', total_tenants: '15' };
    const builder = makeBuilder();
    builder.first = jest.fn().mockResolvedValue(summary);
    const knex    = makeKnex({ residents: builder });

    const { getResidentSummary } = getRepo();
    const result = await getResidentSummary.call(knex, { society_id: 1, logTrace: 'tr' });

    expect(builder.where).toHaveBeenCalledWith({ society_id: 1 });
    expect(result).toEqual(summary);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// BUG DOCUMENTATION: Missing functions
// ══════════════════════════════════════════════════════════════════════════════

describe('residentsRepo — MISSING FUNCTIONS (BUG)', () => {
  it('[FAIL-BUG] softDeleteVehiclesByResident is NOT exported from the repository', () => {
    const repo = getRepo();
    expect(repo.softDeleteVehiclesByResident).toBeUndefined();
  });

  it('[FAIL-BUG] softDeletePetsByResident is NOT exported from the repository', () => {
    const repo = getRepo();
    expect(repo.softDeletePetsByResident).toBeUndefined();
  });

  it('[PASS] confirms all EXISTING exported functions', () => {
    const repo = getRepo();
    const expectedFns = [
      'createOne', 'findAllWithJoins', 'countWithFilters', 'findByIdWithJoins',
      'findAllVehicles', 'findAllPets', 'findVehicleByRegistration',
      'createVehicle', 'createPet', 'moveOut', 'updateById', 'softDeleteById',
      'checkActiveByType', 'getResidentSummary', 'getDashboardStats',
      'findActiveLease', 'getAllLeases',
    ];
    expectedFns.forEach(fn => {
      expect(typeof repo[fn]).toBe('function');
    });
  });
});
