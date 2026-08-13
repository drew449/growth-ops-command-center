import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getWistiaFunnelMetrics } from "./wistia";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getWistiaFunnelMetrics", () => {
  beforeEach(() => {
    vi.stubEnv("WISTIA_API_TOKEN", "test-token");
    vi.stubEnv("WISTIA_MEDIA_IDS", "abc123,def456");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sums loads/plays and computes a load-weighted engagement rate across media", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = input.toString();
      if (url.includes("abc123")) {
        return jsonResponse({ stats: { load_count: 100, play_count: 40, engagement: 0.5 } });
      }
      if (url.includes("def456")) {
        return jsonResponse({ stats: { load_count: 300, play_count: 90, engagement: 0.3 } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getWistiaFunnelMetrics();

    expect(overlay.vsl_page_visits).toEqual({ status: "best_effort", value: 400 });
    expect(overlay.vsl_play_rate.value).toBeCloseTo((130 / 400) * 100, 5);
    // weighted engagement = (0.5*100 + 0.3*300) / 400 = 140/400 = 0.35 -> 35%
    expect(overlay.vsl_engagement_rate.value).toBeCloseTo(35, 5);
  });

  it("throws if not configured", async () => {
    vi.unstubAllEnvs();
    await expect(getWistiaFunnelMetrics()).rejects.toThrow();
  });
});
