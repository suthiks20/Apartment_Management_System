jest.mock("../../repository/visitors");

const visitorsRepoMock = require("../../repository/visitors");
const { mockPass } = require("../../repository/__mocks__/visitors.mock");
const checkInPassService = require("../checkInPass");

const mockTrx = {};
const mockKnex = { transaction: jest.fn(cb => cb(mockTrx)) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const mockUser = { user_id: "00000000-0000-0000-0000-000000000010", role: "SECURITY", society_id: 1 };

beforeEach(() => {
  jest.clearAllMocks();
});

describe("checkInPassService", () => {
  it("throws 404 when pass not found", async () => {
    const repo = visitorsRepoMock();
    repo.findPassById.mockResolvedValue(null);

    const service = checkInPassService(mockFastify);
    await expect(
      service({ params: { id: "non-existent-pass" }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it("creates visitor and checks in when pass is valid", async () => {
    const repo = visitorsRepoMock();
    const pass = { ...mockPass, is_active: true, valid_from: "2000-01-01", valid_until: "2099-01-01" };
    repo.findPassById.mockResolvedValue(pass);
    repo.createVisitor.mockResolvedValue({ id: "new-visitor-id" });
    repo.checkIn.mockResolvedValue({ id: "new-visitor-id", status: "CHECKED_IN" });

    const service = checkInPassService(mockFastify);
    const res = await service({ params: { id: pass.id }, user: mockUser, logTrace: {} });
    expect(res.data.status).toBe("CHECKED_IN");
  });
});
