import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getCloseSnapshot } from "./close";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getCloseSnapshot", () => {
  beforeEach(() => {
    vi.stubEnv("CLOSE_API_KEY", "test-key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("aggregates opportunities and leads into a DashboardSnapshot", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(input.toString());
      if (url.pathname === "/api/v1/opportunity/") {
        return jsonResponse({
          data: [
            { id: "o1", value: 10000, status_label: "Closed", status_type: "won", user_id: "u1", user_name: "Alice", date_won: "2026-05-15T00:00:00Z", expected_close_date: null, date_created: "2026-05-01T00:00:00Z" },
            { id: "o2", value: 5000, status_label: "Lost", status_type: "lost", user_id: "u1", user_name: "Alice", date_won: null, expected_close_date: "2026-05-20T00:00:00Z", date_created: "2026-05-02T00:00:00Z" },
            { id: "o3", value: 3000, status_label: "New Lead", status_type: "active", user_id: "u2", user_name: "Bob", date_won: null, expected_close_date: null, date_created: "2026-06-01T00:00:00Z" },
          ],
          has_more: false,
        });
      }
      if (url.pathname === "/api/v1/lead/") {
        return jsonResponse({ data: [{ id: "l1", status_label: "New Lead", date_created: "2026-05-01T00:00:00Z" }, { id: "l2", status_label: "Contacted", date_created: "2026-05-03T00:00:00Z" }], has_more: false });
      }
      throw new Error(`Unexpected URL: ${url.pathname}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const snapshot = await getCloseSnapshot();

    expect(snapshot.isLive).toBe(true);
    expect(snapshot.totals.leadCount).toBe(2);
    expect(snapshot.totals.opportunityCount).toBe(3);
    expect(snapshot.totals.wonCount).toBe(1);
    expect(snapshot.totals.lostCount).toBe(1);
    expect(snapshot.totals.activeCount).toBe(1);
    expect(snapshot.totals.wonRevenueCents).toBe(10000);
    expect(snapshot.totals.lostRevenueCents).toBe(5000);
    expect(snapshot.totals.activePipelineCents).toBe(3000);

    // Won bucketed by date_won's month, lost by expected_close_date's month
    expect(snapshot.revenueByMonth).toEqual([
      { month: "2026-05-01", wonCents: 10000, lostCents: 5000, wonCount: 1, lostCount: 1 },
    ]);

    // Rep aggregation
    const alice = snapshot.reps.find((r) => r.userId === "u1");
    expect(alice).toMatchObject({ name: "Alice", wonCount: 1, wonCents: 10000, lostCount: 1 });
    const bob = snapshot.reps.find((r) => r.userId === "u2");
    expect(bob).toMatchObject({ name: "Bob", activeCount: 1 });
  });

  it("paginates until has_more is false", async () => {
    let opportunityCalls = 0;
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(input.toString());
      if (url.pathname === "/api/v1/opportunity/") {
        opportunityCalls += 1;
        const skip = url.searchParams.get("_skip");
        if (skip === "0") {
          return jsonResponse({
            data: [{ id: "o1", value: 100, status_label: "Closed", status_type: "won", user_id: "u1", user_name: "Alice", date_won: "2026-05-01T00:00:00Z", expected_close_date: null, date_created: "2026-05-01T00:00:00Z" }],
            has_more: true,
          });
        }
        return jsonResponse({ data: [{ id: "o2", value: 200, status_label: "Closed", status_type: "won", user_id: "u1", user_name: "Alice", date_won: "2026-05-02T00:00:00Z", expected_close_date: null, date_created: "2026-05-02T00:00:00Z" }], has_more: false });
      }
      return jsonResponse({ data: [], has_more: false });
    });
    vi.stubGlobal("fetch", fetchMock);

    const snapshot = await getCloseSnapshot();
    expect(opportunityCalls).toBe(2);
    expect(snapshot.totals.opportunityCount).toBe(2);
    expect(snapshot.totals.wonRevenueCents).toBe(300);
  });

  it("throws if CLOSE_API_KEY is missing", async () => {
    vi.unstubAllEnvs();
    await expect(getCloseSnapshot()).rejects.toThrow("CLOSE_API_KEY");
  });
});
