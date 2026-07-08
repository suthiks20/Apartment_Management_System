jest.mock("../../repository/visitors");

const visitorsRepoMock = require("../../repository/visitors");
const { mockVisitor } = require("../../repository/__mocks__/visitors.mock");
const checkOutService = require("../checkOut");

const mockTrx = {};
const mockKnex = { transaction: jest.fn(cb => cb(mockTrx)) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const mockUser = { user_id: "00000000-0000-0000-0000-000000000010", role: "SECURITY", society_id: 1 };

beforeEach(() => jest.clearAllMocks());

describe("checkOutService", () => {
  it("throws 404 when visitor not found", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue(null);

    const service = checkOutService(mockFastify);
    await expect(
      service({ params: { id: "non-existent-id" }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it("throws 422 when visitor already checked out", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue({ ...mockVisitor, status: "CHECKED_OUT" });

    const service = checkOutService(mockFastify);
    await expect(
      service({ params: { id: mockVisitor.id }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 when visitor is pending (never checked in)", async () => {
    const repo = visitorsRepoMock();
    repo.findVisitorById.mockResolvedValue({ ...mockVisitor, status: "PENDING" });

    const service = checkOutService(mockFastify);
    await expect(
      service({ params: { id: mockVisitor.id }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("successfully checks out a CHECKED_IN visitor", async () => {
    const repo = visitorsRepoMock();
    const checkedInVisitor = { ...mockVisitor, status: "CHECKED_IN", check_in_at: new Date().toISOString() };
    repo.findVisitorById.mockResolvedValue(checkedInVisitor);
    repo.checkOut.mockResolvedValue({ ...checkedInVisitor, status: "CHECKED_OUT", check_out_at: new Date().toISOString() });

    const service = checkOutService(mockFastify);
    const result = await service({ params: { id: mockVisitor.id }, user: mockUser, logTrace: {} });

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("CHECKED_OUT");
  });
});
