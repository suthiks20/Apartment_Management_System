'use strict';

/**
 * AUDIT TEST: residents/services/update.js
 *
 * Uses findByIdWithJoins (NOT findById — existing test mocks wrong method).
 * Strips: society_id, resident_id, created_at, updated_at from body.
 * Does NOT strip unit_id (unlike what old test expects).
 * Throws 404 when resident not found.
 *
 * BUG DOCUMENTED (existing update.test.js):
 *   - Mocks `findById` but service uses `findByIdWithJoins`
 *   - Test expects unit_id to be stripped — but the service does NOT strip it
 *   - Test for 'PRIMARY relationship conflict' tests logic that doesn't exist in service
 */

jest.mock('../repository/residents');

const updateResidentsService = require('../services/update');
const residentsRepo           = require('../repository/residents');

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn() },
};

const mockRepo = {
  findByIdWithJoins: jest.fn(), // ← CORRECT function name
  updateById:        jest.fn(),
};

residentsRepo.mockReturnValue(mockRepo);

const mockKnex = {};

beforeEach(() => {
  jest.clearAllMocks();
  mockFastify.knex = Promise.resolve(mockKnex);
});

// ── TESTS ─────────────────────────────────────────────────────────────────────

describe('updateResidentsService — happy path', () => {
  it('[PASS] updates resident full_name successfully', async () => {
    const existing = { id: 'uuid-1', full_name: 'Old Name', resident_type: 'OWNER', unit_id: 1, society_id: 1 };
    const updated  = { ...existing, full_name: 'New Name' };

    mockRepo.findByIdWithJoins.mockResolvedValue(existing);
    mockRepo.updateById.mockResolvedValue(updated);

    const service = updateResidentsService(mockFastify);
    const result  = await service({
      params: { id: 'uuid-1' },
      body:   { full_name: 'New Name' },
      logTrace: 'tr-1',
    });

    expect(result.full_name).toBe('New Name');
    expect(mockRepo.findByIdWithJoins).toHaveBeenCalledTimes(1);
    expect(mockRepo.updateById).toHaveBeenCalledTimes(1);
  });

  it('[PASS] updates mobile_primary successfully', async () => {
    const existing = { id: 'uuid-2', mobile_primary: '9001111111', unit_id: 1, society_id: 1 };
    const updated  = { ...existing, mobile_primary: '9009999999' };

    mockRepo.findByIdWithJoins.mockResolvedValue(existing);
    mockRepo.updateById.mockResolvedValue(updated);

    const service = updateResidentsService(mockFastify);
    const result  = await service({
      params: { id: 'uuid-2' },
      body:   { mobile_primary: '9009999999' },
      logTrace: 'tr-2',
    });

    expect(result.mobile_primary).toBe('9009999999');
  });

  it('[PASS] updates is_active to false (move-out style)', async () => {
    const existing = { id: 'uuid-3', is_active: true, unit_id: 1, society_id: 1 };
    const updated  = { ...existing, is_active: false };

    mockRepo.findByIdWithJoins.mockResolvedValue(existing);
    mockRepo.updateById.mockResolvedValue(updated);

    const service = updateResidentsService(mockFastify);
    const result  = await service({
      params: { id: 'uuid-3' },
      body:   { is_active: false },
      logTrace: 'tr-3',
    });

    expect(result.is_active).toBe(false);
  });
});

describe('updateResidentsService — field stripping', () => {
  it('[PASS] strips society_id from update payload', async () => {
    const existing = { id: 'uuid-4', society_id: 1, unit_id: 1 };
    mockRepo.findByIdWithJoins.mockResolvedValue(existing);
    mockRepo.updateById.mockImplementation(({ input }) => Promise.resolve(input));

    const service = updateResidentsService(mockFastify);
    await service({
      params: { id: 'uuid-4' },
      body:   { full_name: 'Test', society_id: 99 },
      logTrace: 'tr-strip-soc',
    });

    const callInput = mockRepo.updateById.mock.calls[0][0].input;
    expect(callInput.society_id).toBeUndefined();
  });

  it('[PASS] strips resident_id from update payload', async () => {
    const existing = { id: 'uuid-5', society_id: 1 };
    mockRepo.findByIdWithJoins.mockResolvedValue(existing);
    mockRepo.updateById.mockImplementation(({ input }) => Promise.resolve(input));

    const service = updateResidentsService(mockFastify);
    await service({
      params: { id: 'uuid-5' },
      body:   { full_name: 'Test', resident_id: 'uuid-5' },
      logTrace: 'tr-strip-rid',
    });

    const callInput = mockRepo.updateById.mock.calls[0][0].input;
    expect(callInput.resident_id).toBeUndefined();
  });

  it('[PASS] strips created_at and updated_at from update payload', async () => {
    const existing = { id: 'uuid-6', society_id: 1 };
    mockRepo.findByIdWithJoins.mockResolvedValue(existing);
    mockRepo.updateById.mockImplementation(({ input }) => Promise.resolve(input));

    const service = updateResidentsService(mockFastify);
    await service({
      params: { id: 'uuid-6' },
      body:   { full_name: 'Test', created_at: '2020-01-01', updated_at: '2021-01-01' },
      logTrace: 'tr-strip-ts',
    });

    const callInput = mockRepo.updateById.mock.calls[0][0].input;
    expect(callInput.created_at).toBeUndefined();
    expect(callInput.updated_at).toBeUndefined();
  });

  it('[PASS-DOCUMENT] unit_id is NOT stripped (actual behavior, old test was wrong)', async () => {
    // The existing update.test.js expected unit_id to be stripped.
    // The ACTUAL service only strips: society_id, resident_id, created_at, updated_at
    const existing = { id: 'uuid-7', society_id: 1, unit_id: 1 };
    mockRepo.findByIdWithJoins.mockResolvedValue(existing);
    mockRepo.updateById.mockImplementation(({ input }) => Promise.resolve(input));

    const service = updateResidentsService(mockFastify);
    await service({
      params: { id: 'uuid-7' },
      body:   { full_name: 'Test', unit_id: 10 },  // unit_id in body
      logTrace: 'tr-unit-not-stripped',
    });

    const callInput = mockRepo.updateById.mock.calls[0][0].input;
    // unit_id IS passed through (not stripped by the service)
    expect(callInput.unit_id).toBe(10);
  });
});

describe('updateResidentsService — not found', () => {
  it('[FAIL] throws 404 when resident does not exist', async () => {
    mockRepo.findByIdWithJoins.mockResolvedValue(null);

    const service = updateResidentsService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-nonexistent' }, body: { full_name: 'X' }, logTrace: 'tr-404' })
    ).rejects.toMatchObject({ _code: 404 });
    expect(mockRepo.updateById).not.toHaveBeenCalled();
  });

  it('[FAIL] throws 404 when resident is already deleted (returns undefined)', async () => {
    mockRepo.findByIdWithJoins.mockResolvedValue(undefined);

    const service = updateResidentsService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-deleted' }, body: { full_name: 'X' }, logTrace: 'tr-deleted' })
    ).rejects.toMatchObject({ _code: 404 });
  });
});

describe('updateResidentsService — database failures', () => {
  it('[FAIL] propagates findByIdWithJoins DB failure', async () => {
    mockRepo.findByIdWithJoins.mockRejectedValue(new Error('DB read error'));

    const service = updateResidentsService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-1' }, body: { full_name: 'X' }, logTrace: 'tr-dbr' })
    ).rejects.toThrow('DB read error');
  });

  it('[FAIL] propagates updateById DB failure', async () => {
    mockRepo.findByIdWithJoins.mockResolvedValue({ id: 'uuid-1', society_id: 1 });
    mockRepo.updateById.mockRejectedValue(new Error('DB write error'));

    const service = updateResidentsService(mockFastify);
    await expect(
      service({ params: { id: 'uuid-1' }, body: { full_name: 'X' }, logTrace: 'tr-dbw' })
    ).rejects.toThrow('DB write error');
  });
});
