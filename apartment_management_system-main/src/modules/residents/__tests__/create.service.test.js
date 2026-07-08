'use strict';

/**
 * AUDIT TEST: residents/services/create.js
 *
 * Tests createResidentsService against the ACTUAL implementation.
 * The service:
 *  - validates resident_type in [OWNER, TENANT, FAMILY]
 *  - for TENANT: requires owner_resident_id, resolves owner's unit_id
 *  - validates that unit exists and is active (when unit_id present)
 *  - prevents duplicate OWNER or TENANT per unit (via checkActiveByType)
 *  - strips extraneous fields before insert
 *  - defaults move_in_date to today
 *  - calls recomputeUnitOccupancy after creation
 */

jest.mock('../../commons/helpers', () => ({
  recomputeUnitOccupancy: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../repository/residents');

const createResidentsService = require('../services/create');
const residentsRepo           = require('../repository/residents');
const { recomputeUnitOccupancy } = require('../../commons/helpers');

// ── Knex builder factory ──────────────────────────────────────────────────────
function makeBuilder(resolveWith) {
  const b = {};
  ['insert','select','where','whereNull','whereILike','orWhereILike',
   'leftJoin','returning','update','limit','offset','orderBy',
   'count','countDistinct','distinct','groupBy','sum'].forEach(m => {
    b[m] = jest.fn().mockReturnValue(b);
  });
  b.modify   = jest.fn().mockImplementation(fn => { fn(b); return b; });
  b.first    = jest.fn().mockResolvedValue(resolveWith);
  b.increment = jest.fn().mockResolvedValue(1);
  b.decrement = jest.fn().mockResolvedValue(1);
  b.then      = (resolve, reject) => Promise.resolve(resolveWith).then(resolve, reject);
  return b;
}

// ── Default mock objects ──────────────────────────────────────────────────────
const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
};

const mockRepo = {
  createOne:       jest.fn(),
  checkActiveByType: jest.fn(),
};

residentsRepo.mockReturnValue(mockRepo);

// ── Helper to build a table-aware knex mock ───────────────────────────────────
function makeKnexFn({ owner = null, unit = null, resident = null } = {}) {
  const knex = jest.fn().mockImplementation(table => {
    if (String(table).startsWith('residents')) return makeBuilder(owner ?? resident);
    if (String(table).startsWith('units'))     return makeBuilder(unit);
    return makeBuilder(null);
  });
  knex.raw  = jest.fn().mockReturnValue('raw');
  knex.fn   = { now: jest.fn().mockReturnValue('NOW()') };
  return knex;
}

// ── Setup ─────────────────────────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('createResidentsService — resident_type validation', () => {
  it('[PASS] creates a FAMILY resident successfully', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 1, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockResolvedValue({ id: 'uuid-1', full_name: 'Alice', resident_type: 'FAMILY' });

    const service = createResidentsService(mockFastify);
    const result  = await service({
      body: { society_id: 1, unit_id: 1, full_name: 'Alice', resident_type: 'FAMILY', mobile_primary: '9001234567' },
      logTrace: 'tr-1',
    });

    expect(result).toMatchObject({ id: 'uuid-1', resident_type: 'FAMILY' });
    expect(mockRepo.createOne).toHaveBeenCalledTimes(1);
  });

  it('[PASS] creates an OWNER resident successfully', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 2, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null); // no existing owner
    mockRepo.createOne.mockResolvedValue({ id: 'uuid-2', resident_type: 'OWNER' });

    const service = createResidentsService(mockFastify);
    const result  = await service({
      body: { society_id: 1, unit_id: 2, full_name: 'Bob', resident_type: 'OWNER', mobile_primary: '9001234568' },
      logTrace: 'tr-2',
    });

    expect(result).toMatchObject({ id: 'uuid-2', resident_type: 'OWNER' });
    expect(mockRepo.checkActiveByType).toHaveBeenCalledTimes(1);
  });

  it('[PASS] creates a TENANT resident using owner\'s unit_id', async () => {
    const ownerRecord = { resident_id: 'owner-uuid', unit_id: 5, resident_type: 'OWNER' };
    const unitRecord  = { unit_id: 5, is_active: true };

    // knex('residents') returns owner; knex('units') returns unit
    const knex = jest.fn().mockImplementation(table => {
      if (String(table).startsWith('residents')) return makeBuilder(ownerRecord);
      if (String(table).startsWith('units'))     return makeBuilder(unitRecord);
      return makeBuilder(null);
    });
    knex.raw = jest.fn().mockReturnValue('raw');
    knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };

    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null);
    mockRepo.createOne.mockResolvedValue({ id: 'tenant-uuid', unit_id: 5, resident_type: 'TENANT' });

    const service = createResidentsService(mockFastify);
    const result  = await service({
      body: {
        society_id: 1, full_name: 'Carol', resident_type: 'TENANT',
        owner_resident_id: 'owner-uuid', mobile_primary: '9001234569',
      },
      logTrace: 'tr-3',
    });

    expect(result).toMatchObject({ resident_type: 'TENANT', unit_id: 5 });
  });

  it('[FAIL] throws 400 for invalid resident_type', async () => {
    mockFastify.knex = Promise.resolve(makeKnexFn());

    const service = createResidentsService(mockFastify);
    await expect(
      service({ body: { resident_type: 'GUEST', society_id: 1, unit_id: 1 }, logTrace: 'tr-x' })
    ).rejects.toMatchObject({ _code: 400 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('[FAIL] throws 400 when resident_type is missing', async () => {
    mockFastify.knex = Promise.resolve(makeKnexFn());

    const service = createResidentsService(mockFastify);
    await expect(
      service({ body: { society_id: 1, unit_id: 1 }, logTrace: 'tr-x' })
    ).rejects.toMatchObject({ _code: 400 });
  });
});

describe('createResidentsService — TENANT validations', () => {
  it('[FAIL] throws 400 when TENANT is missing owner_resident_id', async () => {
    mockFastify.knex = Promise.resolve(makeKnexFn());

    const service = createResidentsService(mockFastify);
    await expect(
      service({ body: { resident_type: 'TENANT', society_id: 1 }, logTrace: 'tr-t1' })
    ).rejects.toMatchObject({ _code: 400 });
  });

  it('[FAIL] throws 404 when owner_resident_id resolves to no record', async () => {
    // residents lookup returns null (owner not found)
    const knex = makeKnexFn({ owner: null });
    mockFastify.knex = Promise.resolve(knex);

    const service = createResidentsService(mockFastify);
    await expect(
      service({
        body: { resident_type: 'TENANT', society_id: 1, owner_resident_id: 'bad-uuid', full_name: 'X' },
        logTrace: 'tr-t2',
      })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });
});

describe('createResidentsService — unit validation', () => {
  it('[FAIL] throws 404 when unit_id does not exist or is inactive', async () => {
    // units table returns null
    const knex = makeKnexFn({ unit: null });
    mockFastify.knex = Promise.resolve(knex);

    const service = createResidentsService(mockFastify);
    await expect(
      service({
        body: { resident_type: 'OWNER', society_id: 1, unit_id: 999, full_name: 'X', mobile_primary: '9001234567' },
        logTrace: 'tr-u1',
      })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('[PASS] skips unit validation when no unit_id provided (inactive owner)', async () => {
    // FAMILY or OWNER without unit_id — no unit lookup
    const knex = makeKnexFn();
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockResolvedValue({ id: 'uuid-no-unit', resident_type: 'FAMILY' });

    const service = createResidentsService(mockFastify);
    const result  = await service({
      body: { resident_type: 'FAMILY', society_id: 1, full_name: 'Nounit', mobile_primary: '9001234567' },
      logTrace: 'tr-u2',
    });

    expect(result.id).toBe('uuid-no-unit');
    expect(mockRepo.createOne).toHaveBeenCalledTimes(1);
  });
});

describe('createResidentsService — conflict checks', () => {
  it('[FAIL] throws 409 when an active OWNER already exists for the unit', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 1, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue({ resident_id: 'existing-owner' }); // existing owner

    const service = createResidentsService(mockFastify);
    await expect(
      service({
        body: { resident_type: 'OWNER', society_id: 1, unit_id: 1, full_name: 'Dup', mobile_primary: '9001234567' },
        logTrace: 'tr-c1',
      })
    ).rejects.toMatchObject({ _code: 409 });
    expect(mockRepo.createOne).not.toHaveBeenCalled();
  });

  it('[FAIL] throws 409 when an active TENANT already exists for the unit', async () => {
    const ownerRecord = { resident_id: 'o1', unit_id: 3, resident_type: 'OWNER' };
    const unitRecord  = { unit_id: 3, is_active: true };

    const knex = jest.fn().mockImplementation(table => {
      if (String(table).startsWith('residents')) return makeBuilder(ownerRecord);
      if (String(table).startsWith('units'))     return makeBuilder(unitRecord);
      return makeBuilder(null);
    });
    knex.raw = jest.fn().mockReturnValue('raw');
    knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };

    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue({ resident_id: 'existing-tenant' });

    const service = createResidentsService(mockFastify);
    await expect(
      service({
        body: { resident_type: 'TENANT', society_id: 1, owner_resident_id: 'o1', full_name: 'Dup2', mobile_primary: '9001234568' },
        logTrace: 'tr-c2',
      })
    ).rejects.toMatchObject({ _code: 409 });
  });
});

describe('createResidentsService — field stripping and defaults', () => {
  it('[PASS] strips extraneous fields before insert', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 1, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null);
    mockRepo.createOne.mockImplementation(({ input }) => Promise.resolve(input));

    const service = createResidentsService(mockFastify);
    const result  = await service({
      body: {
        resident_type: 'OWNER', society_id: 1, unit_id: 1, full_name: 'Tester',
        mobile_primary: '9001234567',
        // All these should be stripped:
        id_proof_number: 'AADHAAR123', relationship: 'PRIMARY', gender: 'M',
        date_of_birth: '1990-01-01', id_proof_type: 'AADHAAR',
        mobile_secondary: '9001234568', profile_photo_url: 'http://example.com/photo.jpg',
        fcm_token: 'fcm-abc', occupancy_category: 'OWNER',
      },
      logTrace: 'tr-s1',
    });

    expect(result.id_proof_number).toBeUndefined();
    expect(result.relationship).toBeUndefined();
    expect(result.gender).toBeUndefined();
    expect(result.date_of_birth).toBeUndefined();
    expect(result.id_proof_type).toBeUndefined();
    expect(result.mobile_secondary).toBeUndefined();
    expect(result.profile_photo_url).toBeUndefined();
    expect(result.fcm_token).toBeUndefined();
    expect(result.occupancy_category).toBeUndefined();
    // These should remain
    expect(result.full_name).toBe('Tester');
    expect(result.mobile_primary).toBe('9001234567');
  });

  it('[PASS] defaults move_in_date to today when not provided', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 1, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null);
    mockRepo.createOne.mockImplementation(({ input }) => Promise.resolve(input));

    const service = createResidentsService(mockFastify);
    const result  = await service({
      body: { resident_type: 'OWNER', society_id: 1, unit_id: 1, full_name: 'Tester', mobile_primary: '9001234567' },
      logTrace: 'tr-s2',
    });

    const today = new Date().toISOString().slice(0, 10);
    expect(result.move_in_date).toBe(today);
  });

  it('[PASS] preserves move_in_date when explicitly provided', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 1, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null);
    mockRepo.createOne.mockImplementation(({ input }) => Promise.resolve(input));

    const service = createResidentsService(mockFastify);
    const result  = await service({
      body: { resident_type: 'OWNER', society_id: 1, unit_id: 1, full_name: 'Tester', mobile_primary: '9001234567', move_in_date: '2024-03-15' },
      logTrace: 'tr-s3',
    });

    expect(result.move_in_date).toBe('2024-03-15');
  });
});

describe('createResidentsService — recomputeUnitOccupancy', () => {
  it('[PASS] calls recomputeUnitOccupancy after successful create', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 7, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null);
    mockRepo.createOne.mockResolvedValue({ id: 'uuid-r', unit_id: 7 });

    const service = createResidentsService(mockFastify);
    await service({
      body: { resident_type: 'OWNER', society_id: 1, unit_id: 7, full_name: 'R', mobile_primary: '9001234567' },
      logTrace: 'tr-r1',
    });

    expect(recomputeUnitOccupancy).toHaveBeenCalledWith(expect.anything(), 7);
  });

  it('[PASS] does NOT call recomputeUnitOccupancy when no unit_id', async () => {
    const knex = makeKnexFn();
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.createOne.mockResolvedValue({ id: 'uuid-r2' });

    const service = createResidentsService(mockFastify);
    await service({
      body: { resident_type: 'FAMILY', society_id: 1, full_name: 'R2', mobile_primary: '9001234567' },
      logTrace: 'tr-r2',
    });

    expect(recomputeUnitOccupancy).not.toHaveBeenCalled();
  });

  it('[PASS] swallows recomputeUnitOccupancy errors (non-fatal)', async () => {
    recomputeUnitOccupancy.mockRejectedValueOnce(new Error('DB down'));
    const knex = makeKnexFn({ unit: { unit_id: 8, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null);
    mockRepo.createOne.mockResolvedValue({ id: 'uuid-r3', unit_id: 8 });

    const service = createResidentsService(mockFastify);
    // Should NOT throw even though recomputeUnitOccupancy rejects
    await expect(
      service({
        body: { resident_type: 'OWNER', society_id: 1, unit_id: 8, full_name: 'Safe', mobile_primary: '9001234567' },
        logTrace: 'tr-r3',
      })
    ).resolves.toMatchObject({ id: 'uuid-r3' });
  });
});

describe('createResidentsService — database failures', () => {
  it('[FAIL] propagates createOne database failure', async () => {
    const knex = makeKnexFn({ unit: { unit_id: 1, is_active: true } });
    mockFastify.knex = Promise.resolve(knex);
    mockRepo.checkActiveByType.mockResolvedValue(null);
    mockRepo.createOne.mockRejectedValue(new Error('DB insert failed'));

    const service = createResidentsService(mockFastify);
    await expect(
      service({
        body: { resident_type: 'OWNER', society_id: 1, unit_id: 1, full_name: 'X', mobile_primary: '9001234567' },
        logTrace: 'tr-db1',
      })
    ).rejects.toThrow('DB insert failed');
  });

  it('[FAIL] propagates null body fields gracefully', async () => {
    mockFastify.knex = Promise.resolve(makeKnexFn());

    const service = createResidentsService(mockFastify);
    await expect(
      service({ body: { resident_type: null }, logTrace: 'tr-null' })
    ).rejects.toMatchObject({ _code: 400 });
  });
});
