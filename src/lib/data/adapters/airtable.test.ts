import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getAirtableSnapshot } from "./airtable";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getAirtableSnapshot", () => {
  beforeEach(() => {
    vi.stubEnv("AIRTABLE_TOKEN", "test-token");
    vi.stubEnv("AIRTABLE_BASE_ID", "appTest");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("buckets records by status using the configured Won/Lost labels", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        records: [
          { id: "r1", createdTime: "2026-05-01T00:00:00Z", fields: { Status: "Won", "Deal Value": 500 } },
          { id: "r2", createdTime: "2026-05-02T00:00:00Z", fields: { Status: "Lost", "Deal Value": 200 } },
          { id: "r3", createdTime: "2026-05-03T00:00:00Z", fields: { Status: "In Progress", "Deal Value": 50 } },
        ],
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const snapshot = await getAirtableSnapshot();

    expect(snapshot.isLive).toBe(true);
    expect(snapshot.totals.leadCount).toBe(3);
    expect(snapshot.totals.wonCount).toBe(1);
    expect(snapshot.totals.lostCount).toBe(1);
    expect(snapshot.totals.activeCount).toBe(1);
    expect(snapshot.totals.wonRevenueCents).toBe(50000);
    expect(snapshot.totals.lostRevenueCents).toBe(20000);
    expect(snapshot.totals.activePipelineCents).toBe(5000);
  });

  it("respects custom field-name env overrides", async () => {
    vi.stubEnv("AIRTABLE_STATUS_FIELD", "Deal Stage");
    vi.stubEnv("AIRTABLE_WON_STATUSES", "Paid");
    const fetchMock = vi.fn(async () =>
      jsonResponse({ records: [{ id: "r1", createdTime: "2026-05-01T00:00:00Z", fields: { "Deal Stage": "Paid", "Deal Value": 100 } }] })
    );
    vi.stubGlobal("fetch", fetchMock);

    const snapshot = await getAirtableSnapshot();
    expect(snapshot.totals.wonCount).toBe(1);
    expect(snapshot.totals.wonRevenueCents).toBe(10000);
  });
});
