'use strict';

/**
 * AUDIT TEST: residents/services/getAll.js
 *
 * The getAll service is makeGetAllResidents(fastify) → async fn({ query, user, logTrace }).
 * It makes raw Knex queries (no repository layer) and returns:
 *   { success: true, data: [...], pagination: { page, page_size, total } }
 *
 * NOTE: The existing getAll.test.js is BROKEN — it mocks a non-existent
 * `findAll` repo method and calls the service with a wrong interface signature.
 * These tests cover the ACTUAL implementation.
 */

const makeGetAllResidents = require('../services/getAll');

// ── Knex builder factory ──────────────────────────────────────────────────────
function makeBuilder({ rows = [], total = 0 } = {}) {
  const b = {};
  ['leftJoin','select','whereNull','whereILike','orWhereILike',
   'orderBy','limit','offset','countDistinct'].forEach(m => {
    b[m] = jest.fn().mockReturnValue(b);
  });
  // where must invoke callback (for search) OR act as a filter
  b.where = jest.fn().mockImplementation(function(arg, val) {
    if (typeof arg === 'function') arg.call(b);
    return b;
  });
  b.raw   = jest.fn().mockReturnValue('raw');
  b.first = jest.fn().mockResolvedValue({ total: String(total) });
  // When awaited as data query
  b.then  = (resolve, reject) => Promise.resolve(rows).then(resolve, reject);
  return b;
}

function makeKnex({ rows = [], total = 0 } = {}) {
  const builder = makeBuilder({ rows, total });
  const knex = jest.fn().mockReturnValue(builder);
  knex.raw = jest.fn().mockReturnValue('raw');
  knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };
  return { knex, builder };
}

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
};

beforeEach(() => {
  jest.clearAllMocks();
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('makeGetAllResidents — basic retrieval', () => {
  it('[PASS] returns paginated residents list with defaults', async () => {
    const residents = [
      { id: 'uuid-1', full_name: 'Alice', resident_type: 'OWNER' },
      { id: 'uuid-2', full_name: 'Bob',   resident_type: 'TENANT' },
    ];
    const { knex } = makeKnex({ rows: residents, total: 2 });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    const result  = await service({ query: {}, logTrace: 'tr-1' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(residents);
    expect(result.pagination).toMatchObject({ page: 1, total: 2 });
  });

  it('[PASS] returns empty data array on empty result set', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    const result  = await service({ query: { society_id: 99 }, logTrace: 'tr-empty' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
    expect(result.pagination.total).toBe(0);
  });

  it('[PASS] uses default page=1 and pageSize=99999 when not provided', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    const result  = await service({ query: {}, logTrace: 'tr-defaults' });

    expect(result.pagination.page).toBe(1);
    expect(result.pagination.page_size).toBe(99999);
  });

  it('[PASS] accepts custom page and page_size', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 50 });
    builder.first = jest.fn().mockResolvedValue({ total: '50' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    const result  = await service({ query: { page: '3', page_size: '10' }, logTrace: 'tr-page' });

    expect(result.pagination.page).toBe(3);
    expect(result.pagination.page_size).toBe(10);
    expect(result.pagination.total).toBe(50);
  });
});

describe('makeGetAllResidents — filters', () => {
  it('[PASS] applies society_id filter', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { society_id: 5 }, logTrace: 'tr-soc' });

    // where should have been called with society_id
    expect(builder.where).toHaveBeenCalledWith('r.society_id', 5);
  });

  it('[PASS] applies block_id filter', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { block_id: 3 }, logTrace: 'tr-blk' });

    expect(builder.where).toHaveBeenCalledWith('b.block_id', 3);
  });

  it('[PASS] applies unit_id filter', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { unit_id: 7 }, logTrace: 'tr-unit' });

    expect(builder.where).toHaveBeenCalledWith('r.unit_id', 7);
  });

  it('[PASS] applies resident_type filter', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { resident_type: 'OWNER' }, logTrace: 'tr-type' });

    expect(builder.where).toHaveBeenCalledWith('r.resident_type', 'OWNER');
  });

  it('[PASS] applies is_active=true filter', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { is_active: 'true' }, logTrace: 'tr-active-true' });

    expect(builder.where).toHaveBeenCalledWith('r.is_active', true);
  });

  it('[PASS] applies is_active=false filter', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { is_active: 'false' }, logTrace: 'tr-active-false' });

    expect(builder.where).toHaveBeenCalledWith('r.is_active', false);
  });

  it('[PASS] applies search filter via whereILike', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { search: 'Alice' }, logTrace: 'tr-search' });

    // The where(function) block is called — verify whereILike was called
    expect(builder.whereILike).toHaveBeenCalledWith('r.full_name', '%Alice%');
  });

  it('[PASS] does not apply is_active filter when is_active is empty string', async () => {
    const { knex, builder } = makeKnex({ rows: [], total: 0 });
    builder.first = jest.fn().mockResolvedValue({ total: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await service({ query: { is_active: '' }, logTrace: 'tr-active-empty' });

    // where should NOT have been called with is_active
    const whereCalls = builder.where.mock.calls;
    const hasIsActive = whereCalls.some(call => call[0] === 'r.is_active');
    expect(hasIsActive).toBe(false);
  });
});

describe('makeGetAllResidents — null/edge values', () => {
  it('[PASS] handles null countResult gracefully (falls back to rows.length)', async () => {
    const { knex, builder } = makeKnex({ rows: [{ id: 'uuid-x' }], total: 0 });
    builder.first = jest.fn().mockResolvedValue(null); // count returns null
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    const result  = await service({ query: {}, logTrace: 'tr-null-count' });

    // Falls back to rows.length = 1
    expect(result.pagination.total).toBe(1);
  });

  it('[FAIL] propagates database failure', async () => {
    const { knex, builder } = makeKnex();
    // Simulate DB failure when awaiting data
    builder.then = (resolve, reject) => Promise.reject(new Error('Connection refused')).then(resolve, reject);
    mockFastify.knex = Promise.resolve(knex);

    const service = makeGetAllResidents(mockFastify);
    await expect(service({ query: {}, logTrace: 'tr-dbfail' })).rejects.toThrow('Connection refused');
  });
});
