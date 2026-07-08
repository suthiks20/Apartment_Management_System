jest.mock("../../repository/visitors");

const visitorsRepoMock = require("../../repository/visitors");
const { mockVisitor } = require("../../repository/__mocks__/visitors.mock");
const checkInService = require("../checkIn");

const mockTrx = {};
const mockKnex = { transaction: jest.fn(cb => cb(mockTrx)) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const mockUser = { user_id: "00000000-0000-0000-0000-000000000010", role: "SECURITY", society_id: 1 };

beforeEach(() => {
  jest.clearAllMocks();
  process.env.QR_TOKEN_SECRET = "test-secret-for-unit-tests";
});

describe("checkInService", () => {
  it("throws 404 when visitor not found", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue(null);

    const service = checkInService(mockFastify);
    await expect(
      service({ params: { id: "non-existent-id" }, body: {}, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it("throws 422 when visitor is blacklisted", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue({ ...mockVisitor, is_blacklisted: true });

    const service = checkInService(mockFastify);
    await expect(
      service({ params: { id: mockVisitor.id }, body: {}, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 409 when visitor already checked in", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue({ ...mockVisitor, status: "CHECKED_IN" });

    const service = checkInService(mockFastify);
    await expect(
      service({ params: { id: mockVisitor.id }, body: {}, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 409 });
  });

  it("throws 422 when visitor already checked out", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue({ ...mockVisitor, status: "CHECKED_OUT" });

    const service = checkInService(mockFastify);
    await expect(
      service({ params: { id: mockVisitor.id }, body: {}, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 on OTP mismatch", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue({
      ...mockVisitor,
      otp: "111111",
      otp_expires_at: new Date(Date.now() + 60000).toISOString()
    });

    const service = checkInService(mockFastify);
    await expect(
      service({ params: { id: mockVisitor.id }, body: { otp: "999999" }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 on expired OTP", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue({
      ...mockVisitor,
      otp: "111111",
      otp_expires_at: new Date(Date.now() - 60000).toISOString()
    });

    const service = checkInService(mockFastify);
    await expect(
      service({ params: { id: mockVisitor.id }, body: { otp: "111111" }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });
});
