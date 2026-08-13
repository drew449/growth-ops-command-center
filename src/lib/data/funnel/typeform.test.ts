import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getTypeformFunnelMetrics } from "./typeform";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("getTypeformFunnelMetrics", () => {
  beforeEach(() => {
    vi.stubEnv("TYPEFORM_TOKEN", "test-token");
    vi.stubEnv("TYPEFORM_FORM_ID", "form123");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reads total_items for submissions and computes completion rate from Insights", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = input.toString();
      if (url.includes("/responses")) return jsonResponse({ total_items: 250 });
      if (url.includes("/insights/")) {
        return jsonResponse({ summary: { responses: { completed: 250, total_responses: 500 } } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getTypeformFunnelMetrics();
    expect(overlay.applications_submitted).toEqual({ status: "best_effort", value: 250 });
    expect(overlay.application_completion_rate.value).toBeCloseTo(50, 5);
  });

  it("still returns submission count if Insights is unavailable (e.g. plan doesn't include it)", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = input.toString();
      if (url.includes("/responses")) return jsonResponse({ total_items: 100 });
      if (url.includes("/insights/")) return jsonResponse({ error: "not available on this plan" }, 402);
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getTypeformFunnelMetrics();
    expect(overlay.applications_submitted.value).toBe(100);
    expect(overlay.application_completion_rate).toBeUndefined();
  });

  it("throws if not configured", async () => {
    vi.unstubAllEnvs();
    await expect(getTypeformFunnelMetrics()).rejects.toThrow();
  });
});
