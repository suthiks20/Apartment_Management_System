'use strict';

/**
 * AUDIT TEST: residents/services/summary.js + residents/services/dashboard.js
 */

jest.mock('../repository/residents');

const getResidentSummaryService = require('../services/summary');
const dashboardService          = require('../services/dashboard');
const residentsRepo             = require('../repository/residents');

// ── Knex builder factory ──────────────────────────────────────────────────────
function makeBuilder(result) {
  const b = {};
  ['select','where','whereNull','count','countDistinct'].forEach(m => {
    b[m] = jest.fn().mockReturnValue(b);
  });
  b.first = jest.fn().mockResolvedValue(result);
  b.then  = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return b;
}

function makeKnex(unitStats = null, leaseStats = null, residentStats = null) {
  const unitBuilder    = makeBuilder(unitStats);
  const leaseBuilder   = makeBuilder(leaseStats);
  const defaultBuilder = makeBuilder(residentStats);

  const knex = jest.fn().mockImplementation(table => {
    if (String(table) === 'units')            return unitBuilder;
    if (String(table) === 'lease_agreements') return leaseBuilder;
    return defaultBuilder;
  });
  knex.raw = jest.fn().mockReturnValue('raw');
  knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };
  return { knex, unitBuilder, leaseBuilder, defaultBuilder };
}

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
};

const mockRepo = {
  getResidentSummary: jest.fn(),
  getDashboardStats:  jest.fn(),
};

residentsRepo.mockReturnValue(mockRepo);

beforeEach(() => {
  jest.clearAllMocks();
});

// ══════════════════════════════════════════════════════════════════════════════
// SUMMARY SERVICE TESTS
// ══════════════════════════════════════════════════════════════════════════════

describe('getResidentSummaryService', () => {
  it('[PASS] returns correct numeric summary for a society', async () => {
    mockFastify.knex = Promise.resolve({});
    mockRepo.getResidentSummary.mockResolvedValue({
      total_active:  '42',
      total_owners:  '20',
      total_tenants: '22',
    });

    const service = getResidentSummaryService(mockFastify);
    const result  = await service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 1 }, logTrace: 'tr-1' });

    expect(result.total_active).toBe(42);
    expect(result.total_owners).toBe(20);
    expect(result.total_tenants).toBe(22);
  });

  it('[PASS] uses user.society_id for non-SUPER_ADMIN users', async () => {
    mockFastify.knex = Promise.resolve({});
    mockRepo.getResidentSummary.mockResolvedValue({ total_active: '5', total_owners: '3', total_tenants: '2' });

    const service = getResidentSummaryService(mockFastify);
    await service({ user: { role: 'ADMIN', society_id: 7 }, query: {}, logTrace: 'tr-2' });

    expect(mockRepo.getResidentSummary).toHaveBeenCalledWith(
      expect.objectContaining({ society_id: 7 })
    );
  });

  it('[PASS] uses query.society_id for SUPER_ADMIN', async () => {
    mockFastify.knex = Promise.resolve({});
    mockRepo.getResidentSummary.mockResolvedValue({ total_active: '10', total_owners: '5', total_tenants: '5' });

    const service = getResidentSummaryService(mockFastify);
    await service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 3 }, logTrace: 'tr-3' });

    expect(mockRepo.getResidentSummary).toHaveBeenCalledWith(
      expect.objectContaining({ society_id: 3 })
    );
  });

  it('[PASS] returns zeros when raw result has null values', async () => {
    mockFastify.knex = Promise.resolve({});
    mockRepo.getResidentSummary.mockResolvedValue({
      total_active: null, total_owners: null, total_tenants: null,
    });

    const service = getResidentSummaryService(mockFastify);
    const result  = await service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 1 }, logTrace: 'tr-null' });

    expect(result.total_active).toBe(0);
    expect(result.total_owners).toBe(0);
    expect(result.total_tenants).toBe(0);
  });

  it('[PASS] returns zeros when getResidentSummary returns null', async () => {
    mockFastify.knex = Promise.resolve({});
    mockRepo.getResidentSummary.mockResolvedValue(null);

    const service = getResidentSummaryService(mockFastify);
    const result  = await service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 1 }, logTrace: 'tr-null2' });

    expect(result.total_active).toBe(0);
  });

  it('[FAIL] propagates DB error from getResidentSummary', async () => {
    mockFastify.knex = Promise.resolve({});
    mockRepo.getResidentSummary.mockRejectedValue(new Error('DB timeout'));

    const service = getResidentSummaryService(mockFastify);
    await expect(
      service({ user: { role: 'SUPER_ADMIN' }, query: { society_id: 1 }, logTrace: 'tr-dberr' })
    ).rejects.toThrow('DB timeout');
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// DASHBOARD SERVICE TESTS
// ══════════════════════════════════════════════════════════════════════════════

describe('dashboardService', () => {
  it('[PASS] returns complete flat + nested dashboard stats', async () => {
    const residentStats = {
      total_residents: '100', active_residents: '80',
      total_owners: '40', total_tenants: '40', total_members: '200',
      move_ins_this_month: '5', move_outs_this_month: '2',
    };
    const unitStats  = { total_units: '50', vacant_units: '10', occupied_units: '40' };
    const leaseStats = { active_leases: '30' };

    mockRepo.getDashboardStats.mockResolvedValue(residentStats);
    const { knex } = makeKnex(unitStats, leaseStats);
    mockFastify.knex = Promise.resolve(knex);

    const service = dashboardService(mockFastify);
    const result  = await service({ query: { society_id: 1 }, logTrace: 'tr-dash1' });

    // Flat fields
    expect(result.total_units).toBe(50);
    expect(result.occupied_units).toBe(40);
    expect(result.vacant_units).toBe(10);
    expect(result.total_residents).toBe(100);
    expect(result.active_residents).toBe(80);
    expect(result.active_leases).toBe(30);

    // Nested backward-compat
    expect(result.residents.total).toBe(100);
    expect(result.units.vacant).toBe(10);
  });

  it('[PASS] calculates occupancy_pct correctly', async () => {
    mockRepo.getDashboardStats.mockResolvedValue({ total_residents: '0', active_residents: '0',
      total_owners: '0', total_tenants: '0', total_members: '0',
      move_ins_this_month: '0', move_outs_this_month: '0' });

    const { knex } = makeKnex(
      { total_units: '4', vacant_units: '1', occupied_units: '3' },
      { active_leases: '0' }
    );
    mockFastify.knex = Promise.resolve(knex);

    const service = dashboardService(mockFastify);
    const result  = await service({ query: { society_id: 1 }, logTrace: 'tr-occ' });

    expect(result.occupancy_pct).toBe(75);
  });

  it('[PASS] returns occupancy_pct=0 when total_units=0 (division by zero guard)', async () => {
    mockRepo.getDashboardStats.mockResolvedValue({ total_residents: '0', active_residents: '0',
      total_owners: '0', total_tenants: '0', total_members: '0',
      move_ins_this_month: '0', move_outs_this_month: '0' });

    const { knex } = makeKnex({ total_units: '0', vacant_units: '0', occupied_units: '0' }, { active_leases: '0' });
    mockFastify.knex = Promise.resolve(knex);

    const service = dashboardService(mockFastify);
    const result  = await service({ query: { society_id: 1 }, logTrace: 'tr-zero' });

    expect(result.occupancy_pct).toBe(0);
    expect(result.units.occupancy_rate_percent).toBe(0);
  });

  it('[PASS] handles null unit/lease stats gracefully with defaults', async () => {
    mockRepo.getDashboardStats.mockResolvedValue(null);
    const { knex } = makeKnex(null, null);
    mockFastify.knex = Promise.resolve(knex);

    const service = dashboardService(mockFastify);
    const result  = await service({ query: { society_id: 1 }, logTrace: 'tr-null' });

    expect(result.total_residents).toBe(0);
    expect(result.total_units).toBe(0);
    expect(result.occupancy_pct).toBe(0);
  });

  it('[PASS] swallows lease_agreements query error (catch inside service)', async () => {
    mockRepo.getDashboardStats.mockResolvedValue({ total_residents: '10', active_residents: '8',
      total_owners: '4', total_tenants: '4', total_members: '16',
      move_ins_this_month: '1', move_outs_this_month: '0' });

    const unitBuilder  = makeBuilder({ total_units: '10', vacant_units: '2', occupied_units: '8' });
    // Lease query rejects — the service catches with .catch(() => ({ active_leases: 0 }))
    const leaseBuilder = makeBuilder(null);
    leaseBuilder.first = jest.fn().mockRejectedValue(new Error('Table not found'));
    leaseBuilder.then  = (resolve, reject) =>
      Promise.reject(new Error('Table not found')).then(resolve, reject);

    const knex = jest.fn().mockImplementation(table => {
      if (String(table) === 'units')            return unitBuilder;
      if (String(table) === 'lease_agreements') return leaseBuilder;
      return makeBuilder(null);
    });
    knex.raw = jest.fn().mockReturnValue('raw');
    knex.fn  = { now: jest.fn().mockReturnValue('NOW()') };
    mockFastify.knex = Promise.resolve(knex);

    const service = dashboardService(mockFastify);
    const result  = await service({ query: { society_id: 1 }, logTrace: 'tr-lease-err' });

    // lease error is caught → active_leases = 0
    expect(result.active_leases).toBe(0);
  });
});
