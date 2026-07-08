jest.mock("../../repository/visitors");

const visitorsRepoMock = require("../../repository/visitors");
const { mockAlert } = require("../../repository/__mocks__/visitors.mock");
const createSosAlertService = require("../createSosAlert");

const mockKnex = { transaction: jest.fn(cb => cb({})) };

const mockFastify = {
  log: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
  knex: Promise.resolve(mockKnex),
  pubsub: { publish: jest.fn().mockResolvedValue(undefined) }
};

const mockUser = { user_id: "00000000-0000-0000-0000-000000000099", role: "RESIDENT", society_id: 1 };

beforeEach(() => jest.clearAllMocks());

describe("createSosAlertService", () => {
  it("creates SOS alert successfully", async () => {
    const repo = visitorsRepoMock();
    repo.createSosAlert.mockResolvedValue(mockAlert);

    const service = createSosAlertService(mockFastify);
    const result = await service({
      body: { alert_type: "FIRE", unit_id: 101, resident_id: "00000000-0000-0000-0000-000000000099", description: "Fire in kitchen" },
      user: mockUser,
      logTrace: {}
    });

    expect(result.success).toBe(true);
    expect(result.data.alert_type).toBe("FIRE");
  });

  it("publishes to pubsub after creating alert", async () => {
    const repo = visitorsRepoMock();
    repo.createSosAlert.mockResolvedValue(mockAlert);

    process.env.GCP_PUBSUB_TOPIC_NOTIFICATIONS = "test-topic";

    const service = createSosAlertService(mockFastify);
    await service({
      body: { alert_type: "MEDICAL", unit_id: 101, resident_id: "00000000-0000-0000-0000-000000000099" },
      user: mockUser,
      logTrace: {}
    });

    expect(mockFastify.pubsub.publish).toHaveBeenCalledWith("test-topic", expect.objectContaining({ event: "SOS_ALERT" }));

    delete process.env.GCP_PUBSUB_TOPIC_NOTIFICATIONS;
  });

  it("does not fail when pubsub publish throws", async () => {
    const repo = visitorsRepoMock();
    repo.createSosAlert.mockResolvedValue(mockAlert);
    mockFastify.pubsub.publish.mockRejectedValue(new Error("pubsub error"));

    process.env.GCP_PUBSUB_TOPIC_NOTIFICATIONS = "test-topic";

    const service = createSosAlertService(mockFastify);
    const result = await service({
      body: { alert_type: "GENERAL", unit_id: 101, resident_id: "00000000-0000-0000-0000-000000000099" },
      user: mockUser,
      logTrace: {}
    });

    expect(result.success).toBe(true);
    expect(mockFastify.log.warn).toHaveBeenCalled();

    delete process.env.GCP_PUBSUB_TOPIC_NOTIFICATIONS;
  });
});
