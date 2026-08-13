import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getGoHighLevelSnapshot } from "./gohighlevel";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getGoHighLevelSnapshot", () => {
  beforeEach(() => {
    vi.stubEnv("GHL_API_KEY", "test-key");
    vi.stubEnv("GHL_LOCATION_ID", "loc_1");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("normalizes GHL opportunities (dollars) and contacts into a DashboardSnapshot", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(input.toString());
      if (url.pathname === "/opportunities/search") {
        return jsonResponse({
          opportunities: [
            { id: "1", name: "Deal 1", pipelineStageId: "s1", status: "won", monetaryValue: 500, assignedTo: "rep1", createdAt: "2026-05-01T00:00:00Z", updatedAt: "2026-05-10T00:00:00Z" },
            { id: "2", name: "Deal 2", pipelineStageId: "s1", status: "lost", monetaryValue: 200, assignedTo: "rep1", createdAt: "2026-05-02T00:00:00Z", updatedAt: "2026-05-11T00:00:00Z" },
            { id: "3", name: "Deal 3", pipelineStageId: "s1", status: "open", monetaryValue: 100, assignedTo: "rep2", createdAt: "2026-05-03T00:00:00Z", updatedAt: "2026-05-03T00:00:00Z" },
          ],
          meta: {},
        });
      }
      if (url.pathname === "/contacts/") {
        return jsonResponse({ contacts: [{ id: "c1", dateAdded: "2026-05-01T00:00:00Z" }], meta: {} });
      }
      throw new Error(`Unexpected URL: ${url.pathname}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const snapshot = await getGoHighLevelSnapshot();

    expect(snapshot.isLive).toBe(true);
    expect(snapshot.totals.leadCount).toBe(1);
    expect(snapshot.totals.opportunityCount).toBe(3);
    expect(snapshot.totals.wonCount).toBe(1);
    expect(snapshot.totals.lostCount).toBe(1);
    expect(snapshot.totals.activeCount).toBe(1);
    // GHL reports dollars; adapter should convert to cents
    expect(snapshot.totals.wonRevenueCents).toBe(50000);
    expect(snapshot.totals.lostRevenueCents).toBe(20000);
    expect(snapshot.totals.activePipelineCents).toBe(10000);

    const rep1 = snapshot.reps.find((r) => r.userId === "rep1");
    expect(rep1).toMatchObject({ wonCount: 1, wonCents: 50000, lostCount: 1 });
  });

  it("throws if credentials are missing", async () => {
    vi.unstubAllEnvs();
    await expect(getGoHighLevelSnapshot()).rejects.toThrow();
  });
});
