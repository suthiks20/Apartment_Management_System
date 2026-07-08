jest.mock("../../repository/visitors");

const visitorsRepoMock = require("../../repository/visitors");
const { mockAlert } = require("../../repository/__mocks__/visitors.mock");
const resolveSosAlertService = require("../resolveSosAlert");

const mockKnex = { transaction: jest.fn(cb => cb({})) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const securityUser = { user_id: "00000000-0000-0000-0000-000000000010", role: "SECURITY", society_id: 1 };
const residentUser = { user_id: "00000000-0000-0000-0000-000000000099", role: "RESIDENT", society_id: 1 };

beforeEach(() => jest.clearAllMocks());

describe("resolveSosAlertService", () => {
  it("throws 403 for non-allowed roles", async () => {
    const service = resolveSosAlertService(mockFastify);
    await expect(
      service({ params: { id: mockAlert.id }, body: { status: "ACKNOWLEDGED" }, user: residentUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 403 });
  });

  it("throws 404 when alert not found", async () => {
    const repo = visitorsRepoMock();
    repo.findSosAlertById.mockResolvedValue(null);

    const service = resolveSosAlertService(mockFastify);
    await expect(
      service({ params: { id: "non-existent" }, body: { status: "ACKNOWLEDGED" }, user: securityUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it("throws 409 when alert is already RESOLVED", async () => {
    const repo = visitorsRepoMock();
    repo.findSosAlertById.mockResolvedValue({ ...mockAlert, status: "RESOLVED" });

    const service = resolveSosAlertService(mockFastify);
    await expect(
      service({ params: { id: mockAlert.id }, body: { status: "RESOLVED" }, user: securityUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 409 });
  });

  it("throws 422 for invalid transition ACKNOWLEDGED → ACKNOWLEDGED", async () => {
    const repo = visitorsRepoMock();
    repo.findSosAlertById.mockResolvedValue({ ...mockAlert, status: "ACKNOWLEDGED" });

    const service = resolveSosAlertService(mockFastify);
    await expect(
      service({ params: { id: mockAlert.id }, body: { status: "ACKNOWLEDGED" }, user: securityUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("successfully acknowledges an ACTIVE alert", async () => {
    const repo = visitorsRepoMock();
    repo.findSosAlertById.mockResolvedValue(mockAlert);
    repo.updateSosAlertStatus.mockResolvedValue({ ...mockAlert, status: "ACKNOWLEDGED" });

    const service = resolveSosAlertService(mockFastify);
    const result = await service({
      params: { id: mockAlert.id },
      body: { status: "ACKNOWLEDGED" },
      user: securityUser,
      logTrace: {}
    });

    expect(result.success).toBe(true);
  });

  it("successfully resolves an ACKNOWLEDGED alert", async () => {
    const repo = visitorsRepoMock();
    repo.findSosAlertById.mockResolvedValue({ ...mockAlert, status: "ACKNOWLEDGED" });
    repo.updateSosAlertStatus.mockResolvedValue({ ...mockAlert, status: "RESOLVED" });

    const service = resolveSosAlertService(mockFastify);
    const result = await service({
      params: { id: mockAlert.id },
      body: { status: "RESOLVED", resolution_notes: "Resolved by team" },
      user: securityUser,
      logTrace: {}
    });

    expect(result.success).toBe(true);
  });
});
