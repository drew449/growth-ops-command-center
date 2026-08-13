import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getInstagramFunnelMetrics } from "./instagram";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("getInstagramFunnelMetrics", () => {
  beforeEach(() => {
    vi.stubEnv("META_ACCESS_TOKEN", "test-token");
    vi.stubEnv("META_IG_USER_ID", "ig123");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sums per-media view/impression insights and reports follower count", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = input.toString();
      if (url.includes("/ig123?fields=followers_count")) {
        return jsonResponse({ followers_count: 5000 });
      }
      if (url.includes("/ig123/media")) {
        return jsonResponse({
          data: [
            { id: "m1", media_product_type: "REELS", timestamp: "2026-05-01T00:00:00Z" },
            { id: "m2", media_product_type: "FEED", timestamp: "2026-05-02T00:00:00Z" },
          ],
        });
      }
      if (url.includes("/m1/insights")) {
        return jsonResponse({ data: [{ values: [{ value: 1200 }] }] });
      }
      if (url.includes("/m2/insights")) {
        return jsonResponse({ data: [{ values: [{ value: 300 }] }] });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getInstagramFunnelMetrics();
    expect(overlay.ig_followers).toEqual({ status: "best_effort", value: 5000 });
    expect(overlay.ig_views).toEqual({ status: "best_effort", value: 1500 });
  });

  it("skips media that don't support insights rather than failing the batch", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = input.toString();
      if (url.includes("followers_count")) return jsonResponse({ followers_count: 10 });
      if (url.includes("/media")) return jsonResponse({ data: [{ id: "m1", media_product_type: "STORY", timestamp: "2026-05-01T00:00:00Z" }] });
      if (url.includes("/m1/insights")) return jsonResponse({ error: "unsupported" }, 400);
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getInstagramFunnelMetrics();
    expect(overlay.ig_views.value).toBe(0);
    expect(overlay.ig_followers.value).toBe(10);
  });

  it("throws if not configured", async () => {
    vi.unstubAllEnvs();
    await expect(getInstagramFunnelMetrics()).rejects.toThrow();
  });
});
