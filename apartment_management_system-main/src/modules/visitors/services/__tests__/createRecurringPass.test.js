const mockVisitorsRepo = require("../../repository/__mocks__/visitors.mock");
const { mockPass } = mockVisitorsRepo;

jest.mock("../../repository/visitors", () => mockVisitorsRepo);

const createRecurringPassService = require("../createRecurringPass");
const { verifyQrToken } = require("../../commons/qrToken");

const mockKnex = { transaction: jest.fn(cb => cb({})) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const mockUser = { user_id: "00000000-0000-0000-0000-000000000099", role: "RESIDENT", society_id: 1 };

const today = new Date().toISOString().slice(0, 10);
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

beforeEach(() => {
  jest.clearAllMocks();
  process.env.QR_TOKEN_SECRET = "test-secret-for-unit-tests";
});

describe("createRecurringPassService", () => {
  it("throws 422 when visitor_name is blank", async () => {
    const service = createRecurringPassService(mockFastify);
    await expect(
      service({
        body: { visitor_name: "  ", unit_id: 101, resident_id: "00000000-0000-0000-0000-000000000099", valid_from: tomorrow, valid_until: nextWeek },
        user: mockUser,
        logTrace: {}
      })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 when valid_from is in the past", async () => {
    const service = createRecurringPassService(mockFastify);
    await expect(
      service({
        body: { visitor_name: "Jane", unit_id: 101, resident_id: "00000000-0000-0000-0000-000000000099", valid_from: yesterday, valid_until: tomorrow },
        user: mockUser,
        logTrace: {}
      })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 422 when valid_until is before valid_from", async () => {
    const service = createRecurringPassService(mockFastify);
    await expect(
      service({
        body: { visitor_name: "Jane", unit_id: 101, resident_id: "00000000-0000-0000-0000-000000000099", valid_from: nextWeek, valid_until: tomorrow },
        user: mockUser,
        logTrace: {}
      })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 409 when duplicate active pass exists", async () => {
    const repo = mockVisitorsRepo();
    repo.findDuplicateActivePass.mockResolvedValue(mockPass);

    const service = createRecurringPassService(mockFastify);
    await expect(
      service({
        body: {
          visitor_name: "Jane",
          visitor_mobile: "9876543211",
          unit_id: 101,
          resident_id: "00000000-0000-0000-0000-000000000099",
          valid_from: tomorrow,
          valid_until: nextWeek
        },
        user: mockUser,
        logTrace: {}
      })
    ).rejects.toMatchObject({ _code: 409 });
  });

  it("creates recurring pass successfully", async () => {
    const repo = mockVisitorsRepo();
    repo.findDuplicateActivePass.mockResolvedValue(null);
    repo.createPass.mockResolvedValue(mockPass);
    repo.updatePassById.mockImplementation(({ input }) => Promise.resolve({ ...mockPass, ...input }));

    const service = createRecurringPassService(mockFastify);
    const result = await service({
      body: {
        visitor_name: "Jane Pass",
        unit_id: 101,
        resident_id: "00000000-0000-0000-0000-000000000099",
        valid_from: tomorrow,
        valid_until: nextWeek
      },
      user: mockUser,
      logTrace: {}
    });

    expect(repo.createPass).toHaveBeenCalledTimes(1);
    expect(JSON.parse(repo.createPass.mock.calls[0][0].input.allowed_days)).toEqual(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]);
    expect(repo.createPass.mock.calls[0][0].input.allowed_time_from).toBeNull();
    expect(repo.createPass.mock.calls[0][0].input.allowed_time_to).toBeNull();
    expect(result.success).toBe(true);
    expect(String(result.data.qr_token).split(".")).toHaveLength(3);

    const updatedPassId = repo.updatePassById.mock.calls[0][0].id;
    const decoded = verifyQrToken(result.data.qr_token, process.env.QR_TOKEN_SECRET);
    expect(decoded.pass_id).toBe(updatedPassId);
    expect(decoded.society_id).toBe(mockUser.society_id);
  });

  it("throws 500 when QR token secret is not configured", async () => {
    delete process.env.QR_TOKEN_SECRET;
    const repo = mockVisitorsRepo();
    repo.findDuplicateActivePass.mockResolvedValue(null);
    repo.createPass.mockResolvedValue(mockPass);

    const service = createRecurringPassService(mockFastify);
    await expect(
      service({
        body: {
          visitor_name: "Jane Pass",
          unit_id: 101,
          resident_id: "00000000-0000-0000-0000-000000000099",
          valid_from: tomorrow,
          valid_until: nextWeek
        },
        user: mockUser,
        logTrace: {}
      })
    ).rejects.toMatchObject({ _code: 500 });
  });
});
