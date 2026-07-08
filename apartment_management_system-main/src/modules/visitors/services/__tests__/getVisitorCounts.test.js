const visitorsRepoFactory = require("../../repository/visitors");

const mockLogTrace = "trace-xyz";

function makeChain(result) {
  const calls = [];
  const chain = {};
  const record = name => (...args) => {
    calls.push([name, ...args]);
    return chain;
  };
  Object.assign(chain, {
    calls,
    count: record("count"),
    where: record("where"),
    andWhere: record("andWhere"),
    whereRaw: record("whereRaw"),
    whereNull: record("whereNull"),
    first: record("first"),
    toSQL: () => ({ sql: "", bindings: [] }),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  });
  return chain;
}

function makeDb(countsByTable) {
  const chains = [];
  const db = jest.fn(tableName => {
    const queue = countsByTable[tableName] || [];
    const result = { total: queue.length > 1 ? queue.shift() : queue[0] ?? 0 };
    const chain = makeChain(result);
    chain.tableName = tableName;
    chains.push(chain);
    return chain;
  });
  db.chains = chains;
  return db;
}

function makeFastify() {
  return { log: { info: jest.fn(), error: jest.fn(), debug: jest.fn() } };
}

describe("visitors repository getVisitorCounts", () => {
  it("counts checked-in visitors regardless of check-in date and returns numbers", async () => {
    const db = makeDb({
      visitors: [7, 18, 3, 2], // today, active, pending, checked-out-today
      delivery_entries: [12],
      sos_alerts: [3],
    });
    const repo = visitorsRepoFactory(makeFastify());

    const counts = await repo.getVisitorCounts.call(db, {
      society_id: 1,
      date: "2026-07-08",
      logTrace: mockLogTrace,
    });

    expect(counts).toEqual({
      today_visitor_count: 7,
      active_visitors: 18,
      pending_visitors: 3,
      checked_out_today: 2,
      delivery_pending_count: 12,
      active_sos_count: 3,
    });

    // The active visitors query filters by status only — no date filter — so
    // visitors checked in on earlier days still count.
    const activeChain = db.chains.find(
      c => c.tableName === "visitors" && c.calls.some(call => call[0] === "where" && call[2] === "CHECKED_IN")
    );
    expect(activeChain.calls.some(call => call[0] === "whereRaw")).toBe(false);
  });

  it("counts pending deliveries without a received-date filter", async () => {
    const db = makeDb({ visitors: [0], delivery_entries: [5], sos_alerts: [0] });
    const repo = visitorsRepoFactory(makeFastify());

    const counts = await repo.getVisitorCounts.call(db, { society_id: 1, logTrace: mockLogTrace });

    expect(counts.delivery_pending_count).toBe(5);
    const deliveryChain = db.chains.find(c => c.tableName === "delivery_entries");
    expect(deliveryChain.calls.some(call => call[0] === "whereRaw")).toBe(false);
  });

  it("compares date-scoped counts against the UTC calendar day", async () => {
    const db = makeDb({ visitors: [1], delivery_entries: [0], sos_alerts: [0] });
    const repo = visitorsRepoFactory(makeFastify());

    await repo.getVisitorCounts.call(db, { society_id: 1, date: "2026-07-08", logTrace: mockLogTrace });

    const dateFilters = db.chains
      .flatMap(c => c.calls)
      .filter(call => call[0] === "whereRaw" && String(call[1]).includes("DATE("));
    expect(dateFilters.length).toBeGreaterThan(0);
    dateFilters.forEach(call => {
      expect(call[1]).toContain("AT TIME ZONE 'UTC'");
      expect(call[2]).toEqual(["2026-07-08"]);
    });
  });
});
