import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getCloseFunnelMetrics } from "./close";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getCloseFunnelMetrics", () => {
  beforeEach(() => {
    vi.stubEnv("CLOSE_API_KEY", "test-key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("computes dials, connection rate, and the Sales/Depos split", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(input.toString());
      if (url.pathname === "/api/v1/activity/call/") {
        const disposition = url.searchParams.get("disposition");
        // 10 outbound dials total, 6 answered
        if (disposition === "answered") {
          return jsonResponse({ data: Array.from({ length: 6 }, (_, i) => ({ id: `a${i}` })), has_more: false });
        }
        return jsonResponse({ data: Array.from({ length: 10 }, (_, i) => ({ id: `d${i}` })), has_more: false });
      }
      if (url.pathname === "/api/v1/opportunity/") {
        return jsonResponse({
          data: [
            { status_type: "won", status_label: "Closed", value: 10000 },
            { status_type: "won", status_label: "Closed", value: 5000 },
            { status_type: "won", status_label: "Instalment Paid", value: 2000 },
            { status_type: "lost", status_label: "Lost", value: 3000 },
            { status_type: "active", status_label: "New Lead", value: 1000 },
          ],
          has_more: false,
        });
      }
      throw new Error(`Unexpected URL: ${url.pathname}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getCloseFunnelMetrics();

    expect(overlay.dials).toEqual({ status: "live", value: 10 });
    expect(overlay.connection_rate.status).toBe("live");
    expect(overlay.connection_rate.value).toBeCloseTo(60, 5); // 6/10 * 100
    expect(overlay.sales).toEqual({ status: "live", value: 2 }); // two "Closed"
    expect(overlay.depos).toEqual({ status: "live", value: 1 }); // one "Instalment Paid"
    expect(overlay.aov_sales_team.value).toBeCloseTo(75, 5); // (10000+5000)/2/100 = $75
    expect(overlay.revenue.value).toBeCloseTo(170, 5); // (10000+5000+2000)/100 = $170 total won
  });

  it("throws if CLOSE_API_KEY is missing", async () => {
    vi.unstubAllEnvs();
    await expect(getCloseFunnelMetrics()).rejects.toThrow("CLOSE_API_KEY");
  });
});
