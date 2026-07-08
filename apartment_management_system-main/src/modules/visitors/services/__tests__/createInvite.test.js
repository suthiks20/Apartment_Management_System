jest.mock("../../repository/visitors");

const visitorsRepoMock = require("../../repository/visitors");
const { mockInvite } = require("../../repository/__mocks__/visitors.mock");
const createInviteService = require("../createInvite");

const mockTrx = {};
const mockKnex = { transaction: jest.fn(cb => cb(mockTrx)) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const mockUser = { user_id: "00000000-0000-0000-0000-000000000099", role: "RESIDENT", society_id: 1 };

const today = new Date().toISOString().slice(0, 10);
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

beforeEach(() => jest.clearAllMocks());

describe("createInviteService", () => {
  it("creates invite successfully for today", async () => {
    const repo = visitorsRepoMock();
    repo.createInvite.mockResolvedValue(mockInvite);

    const service = createInviteService(mockFastify);
    const result = await service({
      body: {
        visitor_name: "Alice",
        visitor_mobile: "9876543212",
        expected_date: today,
        unit_id: 101,
        resident_id: "00000000-0000-0000-0000-000000000099"
      },
      user: mockUser,
      logTrace: {}
    });

    expect(result.success).toBe(true);
    expect(result.data.otp).toBeUndefined();
  });

  it("creates invite successfully for a future date", async () => {
    const repo = visitorsRepoMock();
    repo.createInvite.mockResolvedValue(mockInvite);

    const service = createInviteService(mockFastify);
    const result = await service({
      body: {
        visitor_name: "Bob",
        visitor_mobile: "9876543213",
        expected_date: tomorrow,
        unit_id: 101,
        resident_id: "00000000-0000-0000-0000-000000000099"
      },
      user: mockUser,
      logTrace: {}
    });

    expect(result.success).toBe(true);
  });

  it("throws 422 for a past expected_date", async () => {
    const service = createInviteService(mockFastify);
    await expect(
      service({
        body: {
          visitor_name: "Carol",
          visitor_mobile: "9876543214",
          expected_date: yesterday,
          unit_id: 101,
          resident_id: "00000000-0000-0000-0000-000000000099"
        },
        user: mockUser,
        logTrace: {}
      })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 when visitor_name is blank", async () => {
    const service = createInviteService(mockFastify);
    await expect(
      service({
        body: {
          visitor_name: "   ",
          visitor_mobile: "9876543215",
          expected_date: today,
          unit_id: 101,
          resident_id: "00000000-0000-0000-0000-000000000099"
        },
        user: mockUser,
        logTrace: {}
      })
    ).rejects.toMatchObject({ _code: 422 });
  });
});
