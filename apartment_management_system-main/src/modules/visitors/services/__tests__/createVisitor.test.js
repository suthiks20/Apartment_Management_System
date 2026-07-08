const mockVisitorsRepo = require("../../repository/__mocks__/visitors.mock");

jest.mock("../../repository/visitors", () => mockVisitorsRepo);

const visitorsRepoMock = require("../../repository/visitors");
const { mockVisitor } = require("../../repository/__mocks__/visitors.mock");
const createVisitorService = require("../createVisitor");
const { verifyQrToken } = require("../../commons/qrToken");

const mockTrx = jest.fn();
const mockKnex = Object.assign(
  jest.fn().mockReturnValue({ returning: jest.fn().mockReturnThis(), insert: jest.fn().mockResolvedValue([mockVisitor]) }),
  { transaction: jest.fn(cb => cb(mockTrx)) }
);

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const mockUser = { user_id: "00000000-0000-0000-0000-000000000010", role: "SECURITY", society_id: 1 };

beforeEach(() => {
  jest.clearAllMocks();
  process.env.OTP_EXPIRY_SECONDS = "300";
  process.env.QR_TOKEN_EXPIRY_HOURS = "24";
  process.env.QR_TOKEN_SECRET = "test-secret-for-unit-tests";
});

describe("createVisitorService", () => {
  it("creates a WALK_IN visitor successfully", async () => {
    const repo = visitorsRepoMock();
    repo.createVisitor.mockResolvedValue(mockVisitor);
    repo.updateVisitorById.mockImplementation(({ input }) => Promise.resolve({ ...mockVisitor, ...input }));

    const service = createVisitorService(mockFastify);
    const result = await service({
      body: { visitor_name: "John Doe", visitor_type: "WALK_IN" },
      user: mockUser,
      logTrace: {}
    });

    expect(result.success).toBe(true);
    expect(result.message).toBe("Visitor created successfully");
    expect(result.data).toBeDefined();
    expect(String(result.data.qr_token).split(".")).toHaveLength(3);

    const updatedVisitorId = repo.updateVisitorById.mock.calls[0][0].id;
    const decoded = verifyQrToken(result.data.qr_token, process.env.QR_TOKEN_SECRET);
    expect(decoded.visitor_id).toBe(updatedVisitorId);
    expect(decoded.society_id).toBe(mockUser.society_id);
  });

  it("throws 422 when visitor_name is empty after trim", async () => {
    const service = createVisitorService(mockFastify);
    await expect(
      service({ body: { visitor_name: "   ", visitor_type: "WALK_IN" }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 when PRE_APPROVED visitor is missing unit_id", async () => {
    const service = createVisitorService(mockFastify);
    await expect(
      service({ body: { visitor_name: "Test", visitor_type: "PRE_APPROVED" }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 when PRE_APPROVED visitor is missing resident_id", async () => {
    const service = createVisitorService(mockFastify);
    await expect(
      service({ body: { visitor_name: "Test", visitor_type: "PRE_APPROVED", unit_id: 101 }, user: mockUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });
});
