'use strict';

/**
 * AUDIT TEST: units/services/summary.js
 *
 * getUnitsSummaryService returns numeric unit count breakdown:
 *   { total_units, vacant, owner_occupied, rented }
 */

jest.mock('../repository/units');

const getUnitsSummaryService = require('../services/summary');
const unitsRepo              = require('../repository/units');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
};

const mockRepo = {
  getUnitSummary: jest.fn(),
};

unitsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

beforeEach(() => {
  jest.clearAllMocks();
  mockFastify.knex = Promise.resolve(mockKnex);
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('getUnitsSummaryService — happy path', () => {
  it('[PASS] returns correct numeric summary', async () => {
    mockRepo.getUnitSummary.mockResolvedValue({
      total_units:    '50',
      vacant:         '10',
      owner_occupied: '25',
      rented:         '15',
    });

    const service = getUnitsSummaryService(mockFastify);
    const result  = await service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 1 }, logTrace: 'tr-1' });

    expect(result.total_units).toBe(50);
    expect(result.vacant).toBe(10);
    expect(result.owner_occupied).toBe(25);
    expect(result.rented).toBe(15);
  });

  it('[PASS] passes society_id to getUnitSummary for SUPER_ADMIN', async () => {
    mockRepo.getUnitSummary.mockResolvedValue({ total_units: '20', vacant: '5', owner_occupied: '10', rented: '5' });

    const service = getUnitsSummaryService(mockFastify);
    await service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 3 }, logTrace: 'tr-sa' });

    expect(mockRepo.getUnitSummary).toHaveBeenCalledWith(
      expect.objectContaining({ society_id: 3 })
    );
  });

  it('[PASS] restricts non-SUPER_ADMIN to their own society_id', async () => {
    mockRepo.getUnitSummary.mockResolvedValue({ total_units: '10', vacant: '2', owner_occupied: '5', rented: '3' });

    const service = getUnitsSummaryService(mockFastify);
    await service({
      user: { role: 'ADMIN', society_id: 7 },
      query: { society_id: 999 }, // should be overridden
      logTrace: 'tr-admin',
    });

    expect(mockRepo.getUnitSummary).toHaveBeenCalledWith(
      expect.objectContaining({ society_id: 7 })
    );
  });

  it('[PASS] returns zeros when raw result is null', async () => {
    mockRepo.getUnitSummary.mockResolvedValue(null);

    const service = getUnitsSummaryService(mockFastify);
    const result  = await service({ user: { role: 'SUPER_ADMIN' }, query: {}, logTrace: 'tr-null' });

    expect(result.total_units).toBe(0);
    expect(result.vacant).toBe(0);
    expect(result.owner_occupied).toBe(0);
    expect(result.rented).toBe(0);
  });

  it('[PASS] returns zeros when individual fields are null', async () => {
    mockRepo.getUnitSummary.mockResolvedValue({
      total_units: null, vacant: null, owner_occupied: null, rented: null,
    });

    const service = getUnitsSummaryService(mockFastify);
    const result  = await service({ user: { role: 'SUPER_ADMIN' }, query: {}, logTrace: 'tr-null2' });

    expect(result.total_units).toBe(0);
    expect(result.vacant).toBe(0);
    expect(result.owner_occupied).toBe(0);
    expect(result.rented).toBe(0);
  });

  it('[PASS] no user object falls through (undefined user)', async () => {
    mockRepo.getUnitSummary.mockResolvedValue({ total_units: '5', vacant: '1', owner_occupied: '3', rented: '1' });

    const service = getUnitsSummaryService(mockFastify);
    const result  = await service({ query: { society_id: 1 }, logTrace: 'tr-no-user' });

    expect(result.total_units).toBe(5);
  });
});

describe('getUnitsSummaryService — database failures', () => {
  it('[FAIL] propagates getUnitSummary DB failure', async () => {
    mockRepo.getUnitSummary.mockRejectedValue(new Error('DB timeout'));

    const service = getUnitsSummaryService(mockFastify);
    await expect(
      service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 1 }, logTrace: 'tr-dberr' })
    ).rejects.toThrow('DB timeout');
  });
});
