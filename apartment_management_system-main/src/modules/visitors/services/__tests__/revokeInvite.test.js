jest.mock("../../repository/visitors");

const visitorsRepoMock = require("../../repository/visitors");
const { mockInvite } = require("../../repository/__mocks__/visitors.mock");
const revokeInviteService = require("../revokeInvite");

const mockKnex = { transaction: jest.fn(cb => cb({})) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex)
};

const adminUser = { user_id: "00000000-0000-0000-0000-000000000020", role: "ADMIN", society_id: 1 };
const residentUser = { user_id: mockInvite.resident_id, role: "RESIDENT", society_id: 1 };
const otherResident = { user_id: "00000000-0000-0000-0000-000000000030", role: "RESIDENT", society_id: 1 };

beforeEach(() => jest.clearAllMocks());

describe("revokeInviteService", () => {
  it("throws 404 when invite not found", async () => {
    const repo = visitorsRepoMock();
    repo.findInviteById.mockResolvedValue(null);

    const service = revokeInviteService(mockFastify);
    await expect(
      service({ params: { id: "non-existent" }, body: {}, user: adminUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 404 });
  });

  it("throws 422 when invite is already USED", async () => {
    const repo = visitorsRepoMock();
    repo.findInviteById.mockResolvedValue({ ...mockInvite, status: "USED" });

    const service = revokeInviteService(mockFastify);
    await expect(
      service({ params: { id: mockInvite.id }, body: {}, user: adminUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 422 });
  });

  it("throws 409 when invite is already REVOKED", async () => {
    const repo = visitorsRepoMock();
    repo.findInviteById.mockResolvedValue({ ...mockInvite, status: "REVOKED" });

    const service = revokeInviteService(mockFastify);
    await expect(
      service({ params: { id: mockInvite.id }, body: {}, user: adminUser, logTrace: {} })
    ).rejects.toMatchObject({ _code: 409 });
  });

  it("throws 403 when another resident tries to revoke", async () => {
    const repo = visitorsRepoMock();
    repo.findInviteById.mockResolvedValue(mockInvite);

    const service = revokeInviteService(mockFastify);
    await expect(
      service({ params: { id: mockInvite.id }, body: {}, user: otherResident, logTrace: {} })
    ).rejects.toMatchObject({ _code: 403 });
  });

  it("allows the invite owner (RESIDENT) to revoke", async () => {
    const repo = visitorsRepoMock();
    repo.findInviteById.mockResolvedValue(mockInvite);
    repo.updateInviteStatus.mockResolvedValue({ ...mockInvite, status: "REVOKED", is_active: false });

    const service = revokeInviteService(mockFastify);
    const result = await service({ params: { id: mockInvite.id }, body: {}, user: residentUser, logTrace: {} });

    expect(result.success).toBe(true);
  });

  it("allows ADMIN to revoke any invite", async () => {
    const repo = visitorsRepoMock();
    repo.findInviteById.mockResolvedValue(mockInvite);
    repo.updateInviteStatus.mockResolvedValue({ ...mockInvite, status: "REVOKED", is_active: false });

    const service = revokeInviteService(mockFastify);
    const result = await service({ params: { id: mockInvite.id }, body: { revoke_reason: "No longer needed" }, user: adminUser, logTrace: {} });

    expect(result.success).toBe(true);
  });
});
