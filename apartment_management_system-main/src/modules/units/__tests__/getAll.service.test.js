'use strict';

/**
 * AUDIT TEST: units/services/getAll.js
 *
 * getAllUnitsService:
 *  - uses fastify.knex (NO await — direct sync reference)
 *  - restricts society for non-SUPER_ADMIN users
 *  - maps occupancyStatus RENTED → TENANT_OCCUPIED for DB filter
 *  - maps TENANT_OCCUPIED → RENTED in response normalization
 *  - validates block belongs to society; returns empty if invalid
 *  - returns { success, data, pagination }
 */

jest.mock('../repository/units');

const getAllUnitsService = require('../services/getAll');
const unitsRepo         = require('../repository/units');

// ── Knex builder factory ──────────────────────────────────────────────────────
function makeBuilder(resolveWith = null) {
  const b = {};
  ['select','where','whereNull','whereILike','orWhereILike',
   'leftJoin','limit','offset','orderBy','count','countDistinct'].forEach(m => {
    b[m] = jest.fn().mockReturnValue(b);
  });
  b.first = jest.fn().mockResolvedValue(resolveWith);
  b.then  = (resolve, reject) => Promise.resolve(resolveWith).then(resolve, reject);
  return b;
}

function makeKnex({ blockValid = true, blockResult = null } = {}) {
  const blockBuilder = makeBuilder(blockResult || (blockValid ? { block_id: 3, society_id: 1 } : null));
  const knex = jest.fn().mockImplementation(table => {
    if (String(table) === 'blocks') return blockBuilder;
    return makeBuilder(null);
  });
  knex.raw = jest.fn().mockReturnValue('raw');
  knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };
  return { knex, blockBuilder };
}

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
};

const mockRepo = {
  findAllWithJoins: jest.fn(),
  countWithFilters: jest.fn(),
};

unitsRepo.mockReturnValue(mockRepo);

beforeEach(() => {
  jest.clearAllMocks();
  mockRepo.findAllWithJoins.mockResolvedValue([]);
  mockRepo.countWithFilters.mockResolvedValue(0);
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('getAllUnitsService — basic retrieval', () => {
  it('[PASS] returns paginated units with success:true', async () => {
    const rows = [
      { unit_id: 1, unit_number: 'A-101', unit_type: '2BHK', occupancy_status: 'VACANT',
        floor_number: 1, parking_slots: 1, occupant_count: 0, society_id: 1,
        society_name: 'Test', block_id: 1, block_name: 'A',
        owner_id: null, owner_name: null, tenant_id: null, tenant_name: null, is_active: true },
    ];
    const { knex } = makeKnex();
    mockFastify.knex = knex; // No await
    mockRepo.findAllWithJoins.mockResolvedValue(rows);
    mockRepo.countWithFilters.mockResolvedValue(1);

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ societyId: 1, logTrace: 'tr-1' });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].unit_id).toBe(1);
    expect(result.pagination).toMatchObject({ page: 1, total: 1 });
  });

  it('[PASS] returns empty data and total=0 when no units found', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;
    mockRepo.findAllWithJoins.mockResolvedValue([]);
    mockRepo.countWithFilters.mockResolvedValue(0);

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ societyId: 1, logTrace: 'tr-empty' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
    expect(result.pagination.total).toBe(0);
  });

  it('[PASS] uses default page=1 and pageSize=99999', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    const result  = await service({});

    expect(result.pagination.page).toBe(1);
    expect(result.pagination.page_size).toBe(99999);
  });

  it('[PASS] applies custom pagination', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;
    mockRepo.countWithFilters.mockResolvedValue(100);

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ page: 2, pageSize: 10, logTrace: 'tr-page' });

    expect(result.pagination.page).toBe(2);
    expect(result.pagination.page_size).toBe(10);
  });
});

describe('getAllUnitsService — occupancy_status mapping', () => {
  it('[PASS] maps RENTED filter to TENANT_OCCUPIED before calling repo', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    await service({ occupancyStatus: 'RENTED', logTrace: 'tr-map1' });

    expect(mockRepo.findAllWithJoins).toHaveBeenCalledWith(
      expect.objectContaining({ filters: expect.objectContaining({ occupancy_status: 'TENANT_OCCUPIED' }) })
    );
  });

  it('[PASS] keeps VACANT as-is when passed as occupancy_status', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    await service({ occupancyStatus: 'VACANT', logTrace: 'tr-map2' });

    expect(mockRepo.findAllWithJoins).toHaveBeenCalledWith(
      expect.objectContaining({ filters: expect.objectContaining({ occupancy_status: 'VACANT' }) })
    );
  });

  it('[PASS] maps TENANT_OCCUPIED in response to RENTED', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const row = {
      unit_id: 1, unit_number: 'T-101', occupancy_status: 'TENANT_OCCUPIED',
      unit_type: null, ownership_type: null, parking_slots: null,
      occupant_count: null, society_id: 1, society_name: null,
      block_id: null, block_name: null, floor_number: null,
      owner_id: null, owner_name: null, tenant_id: null, tenant_name: null, is_active: true,
    };
    mockRepo.findAllWithJoins.mockResolvedValue([row]);
    mockRepo.countWithFilters.mockResolvedValue(1);

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ logTrace: 'tr-map3' });

    expect(result.data[0].occupancy_status).toBe('RENTED');
  });

  it('[PASS] keeps OWNER_OCCUPIED as-is in response', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const row = {
      unit_id: 2, unit_number: 'O-101', occupancy_status: 'OWNER_OCCUPIED',
      unit_type: null, ownership_type: null, parking_slots: null,
      occupant_count: null, society_id: 1, society_name: null,
      block_id: null, block_name: null, floor_number: null,
      owner_id: null, owner_name: null, tenant_id: null, tenant_name: null, is_active: true,
    };
    mockRepo.findAllWithJoins.mockResolvedValue([row]);
    mockRepo.countWithFilters.mockResolvedValue(1);

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ logTrace: 'tr-map4' });

    expect(result.data[0].occupancy_status).toBe('OWNER_OCCUPIED');
  });
});

describe('getAllUnitsService — user role restrictions', () => {
  it('[PASS] SUPER_ADMIN can filter by any societyId', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    await service({ societyId: 5, user: { role: 'SUPER_ADMIN' }, logTrace: 'tr-sa' });

    expect(mockRepo.findAllWithJoins).toHaveBeenCalledWith(
      expect.objectContaining({ filters: expect.objectContaining({ society_id: 5 }) })
    );
  });

  it('[PASS] non-SUPER_ADMIN is restricted to their own society_id', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    // User tries to query society 5 but belongs to society 2
    await service({ societyId: 5, user: { role: 'ADMIN', society_id: 2 }, logTrace: 'tr-admin' });

    expect(mockRepo.findAllWithJoins).toHaveBeenCalledWith(
      expect.objectContaining({ filters: expect.objectContaining({ society_id: 2 }) })
    );
  });
});

describe('getAllUnitsService — invalid block validation', () => {
  it('[PASS] returns empty when block does not belong to society', async () => {
    const { knex } = makeKnex({ blockValid: false, blockResult: null }); // null means block not found
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ societyId: 1, blockId: 999, logTrace: 'tr-inv-blk' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
    expect(result.pagination.total).toBe(0);
    // Repo should NOT have been called
    expect(mockRepo.findAllWithJoins).not.toHaveBeenCalled();
  });

  it('[PASS] skips block validation when no blockId provided', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    await service({ societyId: 1, logTrace: 'tr-no-blk' });

    expect(mockRepo.findAllWithJoins).toHaveBeenCalled();
  });

  it('[PASS] skips block validation when no societyId provided', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const service = getAllUnitsService(mockFastify);
    await service({ blockId: 5, logTrace: 'tr-no-soc' });

    // No society+block combo → skip block validation
    expect(mockRepo.findAllWithJoins).toHaveBeenCalled();
  });
});

describe('getAllUnitsService — data normalization', () => {
  it('[PASS] normalizes floor_number to null when null in DB', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const row = {
      unit_id: 10, unit_number: 'G-001', floor_number: null,
      unit_type: null, ownership_type: null, parking_slots: null,
      occupancy_status: 'VACANT', occupant_count: null, society_id: 1,
      society_name: null, block_id: null, block_name: null,
      owner_id: null, owner_name: null, tenant_id: null, tenant_name: null, is_active: true,
    };
    mockRepo.findAllWithJoins.mockResolvedValue([row]);
    mockRepo.countWithFilters.mockResolvedValue(1);

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ logTrace: 'tr-null-floor' });

    expect(result.data[0].floor_number).toBeNull();
  });

  it('[PASS] normalizes parking_slots to 0 when null', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;

    const row = {
      unit_id: 11, unit_number: 'G-002', parking_slots: null,
      unit_type: null, ownership_type: null, floor_number: null,
      occupancy_status: 'VACANT', occupant_count: null, society_id: 1,
      society_name: null, block_id: null, block_name: null,
      owner_id: null, owner_name: null, tenant_id: null, tenant_name: null, is_active: null,
    };
    mockRepo.findAllWithJoins.mockResolvedValue([row]);
    mockRepo.countWithFilters.mockResolvedValue(1);

    const service = getAllUnitsService(mockFastify);
    const result  = await service({ logTrace: 'tr-null-parking' });

    expect(result.data[0].parking_slots).toBe(0);
    expect(result.data[0].is_active).toBe(true); // defaults to true when null/undefined
  });
});

describe('getAllUnitsService — database failures', () => {
  it('[FAIL] propagates findAllWithJoins DB failure', async () => {
    const { knex } = makeKnex();
    mockFastify.knex = knex;
    mockRepo.findAllWithJoins.mockRejectedValue(new Error('DB timeout'));

    const service = getAllUnitsService(mockFastify);
    await expect(service({ logTrace: 'tr-dberr' })).rejects.toThrow('DB timeout');
  });
});
