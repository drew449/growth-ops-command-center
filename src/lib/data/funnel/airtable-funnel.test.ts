import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getAirtableFunnelMetrics } from "./airtable-funnel";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("getAirtableFunnelMetrics", () => {
  const todayIso = new Date().toISOString();
  const yesterdayIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    vi.stubEnv("AIRTABLE_FUNNEL_TOKEN", "test-token");
    vi.stubEnv("AIRTABLE_FUNNEL_BASE_ID", "appFunnel");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("computes Leads, Set/Booked, Booked-SOD, show rate, and close rate", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = input.toString();
      if (url.includes("/Lead%20List")) {
        return jsonResponse({ records: [{ id: "l1", createdTime: todayIso, fields: {} }, { id: "l2", createdTime: yesterdayIso, fields: {} }] });
      }
      if (url.includes("/Call%20Outcome")) {
        return jsonResponse({
          records: [
            { id: "c1", createdTime: todayIso, fields: { "Date Of Call": todayIso, Showed: "Yes", Closed: "Yes" } },
            { id: "c2", createdTime: yesterdayIso, fields: { "Date Of Call": todayIso, Showed: "Yes", Closed: "No" } },
            { id: "c3", createdTime: yesterdayIso, fields: { "Date Of Call": yesterdayIso, Showed: "No", Closed: "No" } },
          ],
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const overlay = await getAirtableFunnelMetrics();

    expect(overlay.leads).toEqual({ status: "best_effort", value: 2 });
    expect(overlay.set_booked).toEqual({ status: "best_effort", value: 1 }); // only c1 created today
    expect(overlay.booked_sod).toEqual({ status: "best_effort", value: 2 }); // c1 + c2 have Date Of Call = today
    expect(overlay.total_calls_show).toEqual({ status: "best_effort", value: 2 }); // c1 + c2 showed Yes
    expect(overlay.setting_show_up_rate.value).toBeCloseTo((2 / 3) * 100, 5); // 2 yes / (2 yes + 1 no)
    expect(overlay.close_rate.value).toBeCloseTo(50, 5); // 1 closed of 2 showed
  });

  it("throws if not configured", async () => {
    vi.unstubAllEnvs();
    await expect(getAirtableFunnelMetrics()).rejects.toThrow();
  });
});
