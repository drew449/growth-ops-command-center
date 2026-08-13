import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getTikTokFunnelMetrics } from "./tiktok";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getTikTokFunnelMetrics", () => {
  beforeEach(() => {
    vi.stubEnv("TIKTOK_ACCESS_TOKEN", "test-token");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sums view counts across paginated video list pages and reports follower count", async () => {
    let page = 0;
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = input.toString();
      if (url.includes("/user/info/")) {
        return jsonResponse({ data: { user: { follower_count: 9000 } } });
      }
      if (url.includes("/video/list/")) {
        page += 1;
        if (page === 1) {
          return jsonResponse({ data: { videos: [{ view_count: 100 }, { view_count: 200 }], cursor: 20, has_more: true } });
        }
        return jsonResponse({ data: { videos: [{ view_count: 50 }], cursor: 21, has_more: false } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getTikTokFunnelMetrics();
    expect(overlay.tiktok_followers).toEqual({ status: "best_effort", value: 9000 });
    expect(overlay.tiktok_views).toEqual({ status: "best_effort", value: 350 });
    expect(page).toBe(2); // confirms pagination actually looped
  });

  it("throws if not configured", async () => {
    vi.unstubAllEnvs();
    await expect(getTikTokFunnelMetrics()).rejects.toThrow();
  });
});
