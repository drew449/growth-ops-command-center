import { describe, it, expect, vi, afterEach } from "vitest";
import { getCloseCommandCenter } from "./close";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getCloseCommandCenter", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("computes Cash Collected, Contract Value, and pipeline breakdown for 'all' range", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(input.toString());
      if (url.pathname === "/api/v1/opportunity/") {
        return jsonResponse({
          data: [
            { status_type: "won", status_label: "Closed", value: 10000, date_created: "2026-05-01T00:00:00Z", date_won: "2026-05-05T00:00:00Z" },
            { status_type: "active", status_label: "Balance Owed", value: 3000, date_created: "2026-05-02T00:00:00Z", date_won: null },
            { status_type: "active", status_label: "Booked", value: 0, date_created: "2026-05-03T00:00:00Z", date_won: null },
            { status_type: "lost", status_label: "Lost", value: 2000, date_created: "2026-05-04T00:00:00Z", date_won: null },
            { status_type: "active", status_label: "Rescheduled", value: 0, date_created: "2026-05-05T00:00:00Z", date_won: null },
          ],
          has_more: false,
        });
      }
      if (url.pathname === "/api/v1/lead/") {
        return jsonResponse({ data: [{ date_created: "2026-05-01T00:00:00Z" }, { date_created: "2026-05-02T00:00:00Z" }], has_more: false });
      }
      throw new Error(`Unexpected URL: ${url.pathname}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const snapshot = await getCloseCommandCenter("offer_1", "Test Offer", { apiKey: "key" }, "all");

    expect(snapshot.isLive).toBe(true);
    expect(snapshot.totalLeads).toBe(2);
    expect(snapshot.cashCollectedCents).toBe(10000);
    expect(snapshot.contractValueCents).toBe(13000); // won + Balance Owed
    expect(snapshot.callsBooked).toBe(1);
    expect(snapshot.reschedules).toBe(1);
    expect(snapshot.closedCount).toBe(1);
    expect(snapshot.closeRatePct).toBeCloseTo(50, 5); // 1 won / (1 won + 1 lost)
    expect(snapshot.ccplCents).toBe(5000); // 10000 / 2 leads

    const closedStage = snapshot.pipeline.find((p) => p.label === "Closed");
    expect(closedStage).toEqual({ label: "Closed", count: 1, statusType: "won" });
  });

  it("filters leads and won opportunities out of range for 'today'", async () => {
    const oldDate = "2020-01-01T00:00:00Z";
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(input.toString());
      if (url.pathname === "/api/v1/opportunity/") {
        return jsonResponse({
          data: [{ status_type: "won", status_label: "Closed", value: 5000, date_created: oldDate, date_won: oldDate }],
          has_more: false,
        });
      }
      if (url.pathname === "/api/v1/lead/") {
        return jsonResponse({ data: [{ date_created: oldDate }], has_more: false });
      }
      throw new Error(`Unexpected URL: ${url.pathname}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const snapshot = await getCloseCommandCenter("offer_1", "Test Offer", { apiKey: "key" }, "today");
    expect(snapshot.totalLeads).toBe(0);
    expect(snapshot.cashCollectedCents).toBe(0);
  });
});
