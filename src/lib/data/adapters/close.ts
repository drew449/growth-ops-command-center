import "server-only";
import type {
  DashboardSnapshot,
  MonthlyRevenuePoint,
  RepPerformance,
} from "../types";

// Live adapter for Close CRM (https://developer.close.com).
// Auth: HTTP Basic, API key as the username, empty password.
// Requires CLOSE_API_KEY in the environment (see .env.example).
//
// NOTE: this pulls opportunities + leads via the standard list endpoints and
// aggregates them in memory, which mirrors exactly what was used to seed the
// demo dataset in ./seed.ts. Close's API does not expose the same
// aggregation endpoints as the Close MCP connector used during development,
// so this is a best-effort v1 implementation — page size / caps below are
// tuned for accounts in the low tens-of-thousands of records. If your account
// is larger, raise MAX_PAGES or move aggregation server-side (Close also
// supports webhook-driven sync for larger datasets).

const BASE_URL = "https://api.close.com/api/v1";
const PAGE_SIZE = 200;
const MAX_PAGES = 25; // safety cap: 25 * 200 = 5,000 records per object type

interface CloseOpportunity {
  id: string;
  value: number | null;
  status_label: string;
  status_type: "active" | "won" | "lost";
  user_id: string;
  user_name: string;
  date_won: string | null;
  expected_close_date: string | null;
  date_created: string;
}

interface CloseLead {
  id: string;
  status_label: string;
  date_created: string;
}

function authHeader(apiKey: string): string {
  const token = Buffer.from(`${apiKey}:`).toString("base64");
  return `Basic ${token}`;
}

async function fetchAllPages<T>(
  path: string,
  apiKey: string,
  fields: string[]
): Promise<T[]> {
  const results: T[] = [];
  let skip = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = `${BASE_URL}${path}?_limit=${PAGE_SIZE}&_skip=${skip}&_fields=${fields.join(",")}`;
    const res = await fetch(url, {
      headers: { Authorization: authHeader(apiKey) },
      // Close data changes constantly; never cache live pulls.
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Close API error ${res.status} on ${path}: ${await res.text()}`);
    }

    const json = (await res.json()) as { data: T[]; has_more: boolean };
    results.push(...json.data);

    if (!json.has_more) break;
    skip += PAGE_SIZE;
  }

  return results;
}

function monthKey(iso: string): string {
  const d = new Date(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

export async function getCloseSnapshot(credentials?: { apiKey: string }): Promise<DashboardSnapshot> {
  const apiKey = credentials?.apiKey ?? process.env.CLOSE_API_KEY;
  if (!apiKey) {
    throw new Error("CLOSE_API_KEY is not set");
  }

  const [opportunities, leads] = await Promise.all([
    fetchAllPages<CloseOpportunity>("/opportunity/", apiKey, [
      "id",
      "value",
      "status_label",
      "status_type",
      "user_id",
      "user_name",
      "date_won",
      "expected_close_date",
      "date_created",
    ]),
    fetchAllPages<CloseLead>("/lead/", apiKey, ["id", "status_label", "date_created"]),
  ]);

  const wonOpps = opportunities.filter((o) => o.status_type === "won");
  const lostOpps = opportunities.filter((o) => o.status_type === "lost");
  const activeOpps = opportunities.filter((o) => o.status_type === "active");

  const wonRevenueCents = wonOpps.reduce((sum, o) => sum + (o.value ?? 0), 0);
  const lostRevenueCents = lostOpps.reduce((sum, o) => sum + (o.value ?? 0), 0);
  const activePipelineCents = activeOpps.reduce((sum, o) => sum + (o.value ?? 0), 0);

  const monthMap = new Map<string, MonthlyRevenuePoint>();
  for (const o of wonOpps) {
    const key = monthKey(o.date_won ?? o.date_created);
    const bucket = monthMap.get(key) ?? { month: key, wonCents: 0, lostCents: 0, wonCount: 0, lostCount: 0 };
    bucket.wonCents += o.value ?? 0;
    bucket.wonCount += 1;
    monthMap.set(key, bucket);
  }
  for (const o of lostOpps) {
    const key = monthKey(o.expected_close_date ?? o.date_created);
    const bucket = monthMap.get(key) ?? { month: key, wonCents: 0, lostCents: 0, wonCount: 0, lostCount: 0 };
    bucket.lostCents += o.value ?? 0;
    bucket.lostCount += 1;
    monthMap.set(key, bucket);
  }
  const revenueByMonth = [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month));

  const funnelMap = new Map<string, number>();
  for (const l of leads) {
    funnelMap.set(l.status_label, (funnelMap.get(l.status_label) ?? 0) + 1);
  }
  const leadFunnel = [...funnelMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, count], i) => ({ id: label.toLowerCase().replace(/[^a-z0-9]+/g, "_"), label, count, order: i + 1 }));

  const repMap = new Map<string, RepPerformance>();
  for (const o of opportunities) {
    if (!o.user_id) continue;
    const rep = repMap.get(o.user_id) ?? {
      userId: o.user_id,
      name: o.user_name || "Unknown",
      wonCount: 0,
      wonCents: 0,
      lostCount: 0,
      activeCount: 0,
    };
    if (o.status_type === "won") {
      rep.wonCount += 1;
      rep.wonCents += o.value ?? 0;
    } else if (o.status_type === "lost") {
      rep.lostCount += 1;
    } else {
      rep.activeCount += 1;
    }
    repMap.set(o.user_id, rep);
  }
  const reps = [...repMap.values()].sort((a, b) => b.wonCents - a.wonCents);

  return {
    sourceLabel: "Close CRM (live)",
    isLive: true,
    asOf: new Date().toISOString(),
    totals: {
      leadCount: leads.length,
      opportunityCount: opportunities.length,
      wonCount: wonOpps.length,
      lostCount: lostOpps.length,
      activeCount: activeOpps.length,
      wonRevenueCents,
      lostRevenueCents,
      activePipelineCents,
    },
    revenueByMonth,
    leadFunnel,
    reps,
    // Campaign attribution needs a custom-field lookup per account; left
    // empty for the live adapter v1 — see README for how to extend this.
    campaigns: [],
  };
}
