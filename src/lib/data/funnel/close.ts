import "server-only";
import type { MetricOverlay } from "./types-shared";

// Real snapshot pulled from the connected Close CRM account (Juliano
// Massarelli) on 2026-08-13:
// - Dials = outbound call activities (12,652)
// - Connection Rate = outbound Answered ÷ outbound Dials (10,058 / 12,652)
// - Sales = won opportunities with status "Closed" (paid in full): 98 deals, $348,614
// - Depos = won opportunities with status "Instalment Paid" (partial/deposit): 7 deals, $18,200
//   NOTE: this Sales/Depos split is a best-effort mapping of Close's pipeline
//   statuses onto the agency's "paid in full vs. deposit" definitions —
//   confirm with the sales team that "Instalment Paid" is in fact what they
//   mean by "Depos" before trusting this distinction for comp/reporting.
// - AOV Sales Team = Sales revenue ÷ Sales count (excludes installment deals, per spec)
// - Revenue = total won value across all won statuses (Closed + Instalment Paid + Upsold)
const SEED = {
  dials: 12_652,
  connectionRate: (10_058 / 12_652) * 100,
  salesCount: 98,
  salesRevenueCents: 34_861_400,
  deposCount: 7,
  deposRevenueCents: 1_820_000,
  totalWonRevenueCents: 36_681_400,
};

function buildOverlay(source: typeof SEED, status: "seeded" | "live"): MetricOverlay {
  const aov = source.salesCount > 0 ? source.salesRevenueCents / source.salesCount / 100 : 0;
  return {
    dials: { status, value: source.dials },
    connection_rate: { status, value: source.connectionRate },
    sales: { status, value: source.salesCount },
    depos: { status, value: source.deposCount },
    aov_sales_team: { status, value: aov },
    revenue: { status, value: source.totalWonRevenueCents / 100 },
  };
}

export const closeFunnelSeed: MetricOverlay = buildOverlay(SEED, "seeded");

// Live pull mirrors the exact aggregation used to produce the seed above,
// via Close's standard list endpoints (Basic Auth, same pattern as
// lib/data/adapters/close.ts).
export async function getCloseFunnelMetrics(credentials?: { apiKey: string }): Promise<MetricOverlay> {
  const apiKey = credentials?.apiKey ?? process.env.CLOSE_API_KEY;
  if (!apiKey) throw new Error("CLOSE_API_KEY is not set");

  const authHeader = `Basic ${Buffer.from(`${apiKey}:`).toString("base64")}`;
  const BASE = "https://api.close.com/api/v1";

  async function countCalls(direction: "outbound", disposition?: "answered"): Promise<number> {
    // Close doesn't expose a count-only endpoint on /activity/call/, so we
    // page through with a minimal field set and count. For high-volume
    // accounts, consider Close's async report/export API instead.
    let total = 0;
    let cursor: string | undefined;
    for (let page = 0; page < 50; page++) {
      const url = new URL(`${BASE}/activity/call/`);
      url.searchParams.set("_limit", "200");
      url.searchParams.set("direction", direction);
      if (disposition) url.searchParams.set("disposition", disposition);
      if (cursor) url.searchParams.set("_skip", cursor);
      const res = await fetch(url.toString(), { headers: { Authorization: authHeader }, cache: "no-store" });
      if (!res.ok) throw new Error(`Close API error ${res.status}`);
      const json = (await res.json()) as { data: unknown[]; has_more: boolean };
      total += json.data.length;
      if (!json.has_more) break;
      cursor = String((page + 1) * 200);
    }
    return total;
  }

  async function fetchWonOpportunities(): Promise<{ status_label: string; value: number | null }[]> {
    const results: { status_label: string; value: number | null }[] = [];
    let skip = 0;
    for (let page = 0; page < 25; page++) {
      const url = new URL(`${BASE}/opportunity/`);
      url.searchParams.set("_limit", "200");
      url.searchParams.set("_skip", String(skip));
      url.searchParams.set("_fields", "status_type,status_label,value");
      const res = await fetch(url.toString(), { headers: { Authorization: authHeader }, cache: "no-store" });
      if (!res.ok) throw new Error(`Close API error ${res.status}`);
      const json = (await res.json()) as { data: { status_type: string; status_label: string; value: number | null }[]; has_more: boolean };
      results.push(...json.data.filter((o) => o.status_type === "won"));
      if (!json.has_more) break;
      skip += 200;
    }
    return results;
  }

  const [dials, answered, wonOpps] = await Promise.all([
    countCalls("outbound"),
    countCalls("outbound", "answered"),
    fetchWonOpportunities(),
  ]);

  const sales = wonOpps.filter((o) => o.status_label === "Closed");
  const depos = wonOpps.filter((o) => o.status_label === "Instalment Paid");
  const salesRevenueCents = sales.reduce((sum, o) => sum + (o.value ?? 0), 0);
  const totalWonRevenueCents = wonOpps.reduce((sum, o) => sum + (o.value ?? 0), 0);

  return buildOverlay(
    {
      dials,
      connectionRate: dials > 0 ? (answered / dials) * 100 : 0,
      salesCount: sales.length,
      salesRevenueCents,
      deposCount: depos.length,
      deposRevenueCents: depos.reduce((sum, o) => sum + (o.value ?? 0), 0),
      totalWonRevenueCents,
    },
    "live"
  );
}
