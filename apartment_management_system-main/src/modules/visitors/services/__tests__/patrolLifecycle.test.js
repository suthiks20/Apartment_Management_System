jest.mock("../../repository/patrol");

const patrolRepoFactory = require("../../repository/patrol");
const startPatrolService = require("../startPatrol");
const pausePatrolService = require("../pausePatrol");
const resumePatrolService = require("../resumePatrol");
const endPatrolService = require("../endPatrol");
const submitScanService = require("../submitScan");

const mockRepo = {
  findActivePatrolByGuard: jest.fn(),
  createPatrol: jest.fn(),
  findPatrolById: jest.fn(),
  updatePatrol: jest.fn(),
};

patrolRepoFactory.mockReturnValue(mockRepo);

const mockKnex = jest.fn((table) => {
  return {
    count: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    first: jest.fn().mockResolvedValue({ count: 0 }),
  };
});
mockKnex.transaction = jest.fn((cb) => cb({}));

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex),
};

const securityUser = { user_id: "00000000-0000-0000-0000-000000000010", role: "SECURITY", society_id: 1 };

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Patrol lifecycle services", () => {
  it("starts a new patrol when no open patrol exists", async () => {
    mockRepo.findActivePatrolByGuard.mockResolvedValue(null);
    mockRepo.createPatrol.mockResolvedValue({ id: "patrol-1", patrol_status: "ACTIVE", started_at: "2026-01-01T00:00:00.000Z" });

    const service = startPatrolService(mockFastify);
    const result = await service({ body: {}, user: securityUser, logTrace: {} });

    expect(result.success).toBe(true);
    expect(result.data.patrol_status).toBe("ACTIVE");
    expect(mockRepo.createPatrol).toHaveBeenCalled();
  });

  it("rejects starting a patrol when an active patrol already exists", async () => {
    mockRepo.findActivePatrolByGuard.mockResolvedValue({ id: "patrol-1", patrol_status: "ACTIVE" });

    const service = startPatrolService(mockFastify);
    await expect(service({ body: {}, user: securityUser, logTrace: {} })).rejects.toMatchObject({ _code: 409 });
  });

  it("pauses an active patrol", async () => {
    mockRepo.findPatrolById.mockResolvedValue({ id: "patrol-1", guard_id: securityUser.user_id, patrol_status: "ACTIVE" });
    mockRepo.updatePatrol.mockResolvedValue({ id: "patrol-1", patrol_status: "PAUSED" });

    const service = pausePatrolService(mockFastify);
    const result = await service({ params: { id: "patrol-1" }, user: securityUser, logTrace: {} });

    expect(result.success).toBe(true);
    expect(result.data.patrol_status).toBe("PAUSED");
  });

  it("rejects pausing a non-active patrol", async () => {
    mockRepo.findPatrolById.mockResolvedValue({ id: "patrol-1", guard_id: securityUser.user_id, patrol_status: "COMPLETED" });

    const service = pausePatrolService(mockFastify);
    await expect(service({ params: { id: "patrol-1" }, user: securityUser, logTrace: {} })).rejects.toMatchObject({ _code: 409 });
  });

  it("resumes a paused patrol", async () => {
    mockRepo.findPatrolById.mockResolvedValue({ id: "patrol-1", guard_id: securityUser.user_id, patrol_status: "PAUSED" });
    mockRepo.updatePatrol.mockResolvedValue({ id: "patrol-1", patrol_status: "ACTIVE" });

    const service = resumePatrolService(mockFastify);
    const result = await service({ params: { id: "patrol-1" }, user: securityUser, logTrace: {} });

    expect(result.success).toBe(true);
    expect(result.data.patrol_status).toBe("ACTIVE");
  });

  it("rejects resuming a patrol that is not paused", async () => {
    mockRepo.findPatrolById.mockResolvedValue({ id: "patrol-1", guard_id: securityUser.user_id, patrol_status: "ACTIVE" });

    const service = resumePatrolService(mockFastify);
    await expect(service({ params: { id: "patrol-1" }, user: securityUser, logTrace: {} })).rejects.toMatchObject({ _code: 409 });
  });

  it("ends a paused patrol as completed when completion is 100%", async () => {
    mockRepo.findPatrolById.mockResolvedValue({ id: "patrol-1", guard_id: securityUser.user_id, patrol_status: "PAUSED", completion_pct: 100 });
    mockRepo.updatePatrol.mockResolvedValue({ id: "patrol-1", patrol_status: "COMPLETED" });

    const service = endPatrolService(mockFastify);
    const result = await service({ params: { id: "patrol-1" }, user: securityUser, logTrace: {} });

    expect(result.success).toBe(true);
    expect(result.data.patrol_status).toBe("COMPLETED");
  });

  it("rejects submitting scan when patrol is paused", async () => {
    mockRepo.findPatrolById.mockResolvedValue({ id: "patrol-1", guard_id: securityUser.user_id, patrol_status: "PAUSED" });

    const service = submitScanService(mockFastify);
    await expect(service({ params: { id: "patrol-1" }, body: { qr_payload: "abc" }, user: securityUser, logTrace: {} })).rejects.toMatchObject({ _code: 409 });
  });
});
