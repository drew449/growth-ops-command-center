import "server-only";
import type { CommandCenterSnapshot, PipelineStageCount, TimeRange } from "./types";

// Real snapshot pulled from the connected Close CRM account (Juliano
// Massarelli) on 2026-08-13, refreshed just before this file was written
// (the account is live — numbers move as the team works leads):
// 4,397 leads, 4,536 opportunities (102 won / 624 lost / 3,810 active).
// Contract Value = won value + "Balance Owed" (signed but not fully paid).
// AOV uses "Closed" (paid-in-full) deals only, matching the funnel model's
// existing Sales/Depos assumption — see lib/data/funnel/close.ts for the
// same caveat about confirming that mapping with the sales team.
const SEED_PIPELINE: PipelineStageCount[] = [
  { label: "New Lead", count: 3265, statusType: "active" },
  { label: "Triage", count: 407, statusType: "active" },
  { label: "Booked", count: 44, statusType: "active" },
  { label: "Rescheduled", count: 13, statusType: "active" },
  { label: "Pending Close", count: 33, statusType: "active" },
  { label: "Balance Owed", count: 48, statusType: "active" },
  { label: "Closed", count: 97, statusType: "won" },
  { label: "Instalment Paid", count: 5, statusType: "won" },
  { label: "Lost", count: 603, statusType: "lost" },
  { label: "DQ", count: 21, statusType: "lost" },
];

export function closeCommandCenterSeed(offerId: string, offerName: string, range: TimeRange): CommandCenterSnapshot {
  const cashCollectedCents = 35_701_400;
  const contractValueCents = cashCollectedCents + 24_308_600;
  const totalLeads = 4397;
  const closedOnlyValueCents = 34_081_400;
  const closedOnlyCount = 97;
  const wonCount = 102;
  const lostCount = 624;
  const callsBooked = 44;

  return {
    offerId,
    offerName,
    isLive: false,
    isDemo: false,
    range,
    rangeSupported: range === "all",
    asOf: "2026-08-13T00:00:00Z",
    cashCollectedCents,
    contractValueCents,
    totalLeads,
    aovCents: Math.round(closedOnlyValueCents / closedOnlyCount),
    callsBooked,
    bookingRatePct: (callsBooked / totalLeads) * 100,
    reschedules: 13,
    showedCount: null,
    showRatePct: null,
    closedCount: wonCount,
    closeRatePct: (wonCount / (wonCount + lostCount)) * 100,
    ccplCents: Math.round(cashCollectedCents / totalLeads),
    pipeline: SEED_PIPELINE,
    notConnected: false,
  };
}

function rangeStart(range: TimeRange): Date | null {
  const now = new Date();
  switch (range) {
    case "today":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case "week":
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "all":
    default:
      return null;
  }
}

interface CloseOpportunityLite {
  status_type: "active" | "won" | "lost";
  status_label: string;
  value: number | null;
  date_created: string;
  date_won: string | null;
}
interface CloseLeadLite {
  date_created: string;
}

export async function getCloseCommandCenter(
  offerId: string,
  offerName: string,
  credentials: { apiKey: string },
  range: TimeRange
): Promise<CommandCenterSnapshot> {
  const authHeader = `Basic ${Buffer.from(`${credentials.apiKey}:`).toString("base64")}`;
  const BASE = "https://api.close.com/api/v1";

  async function fetchAll<T>(path: string, fields: string[]): Promise<T[]> {
    const results: T[] = [];
    let skip = 0;
    for (let page = 0; page < 30; page++) {
      const url = new URL(`${BASE}${path}`);
      url.searchParams.set("_limit", "200");
      url.searchParams.set("_skip", String(skip));
      url.searchParams.set("_fields", fields.join(","));
      const res = await fetch(url.toString(), { headers: { Authorization: authHeader }, cache: "no-store" });
      if (!res.ok) throw new Error(`Close API error ${res.status}`);
      const json = (await res.json()) as { data: T[]; has_more: boolean };
      results.push(...json.data);
      if (!json.has_more) break;
      skip += 200;
    }
    return results;
  }

  const [allOpps, allLeads] = await Promise.all([
    fetchAll<CloseOpportunityLite>("/opportunity/", ["status_type", "status_label", "value", "date_created", "date_won"]),
    fetchAll<CloseLeadLite>("/lead/", ["date_created"]),
  ]);

  const start = rangeStart(range);
  const inRange = (iso: string) => !start || new Date(iso) >= start;

  const leads = allLeads.filter((l) => inRange(l.date_created));
  // Opportunities are scoped by when they closed (won) or were created
  // (everything else) — "in range" means "activity relevant to this
  // window", not literally created in it.
  const opps = allOpps.filter((o) => inRange(o.date_won ?? o.date_created));

  const won = opps.filter((o) => o.status_type === "won");
  const lost = opps.filter((o) => o.status_type === "lost");
  const closedOnly = won.filter((o) => o.status_label === "Closed");
  const balanceOwed = opps.filter((o) => o.status_label === "Balance Owed");
  const booked = opps.filter((o) => o.status_label === "Booked");
  const rescheduled = opps.filter((o) => o.status_label === "Rescheduled");

  const cashCollectedCents = won.reduce((sum, o) => sum + (o.value ?? 0), 0);
  const contractValueCents = cashCollectedCents + balanceOwed.reduce((sum, o) => sum + (o.value ?? 0), 0);
  const closedOnlyValueCents = closedOnly.reduce((sum, o) => sum + (o.value ?? 0), 0);

  const pipelineMap = new Map<string, PipelineStageCount>();
  for (const o of opps) {
    const existing = pipelineMap.get(o.status_label);
    if (existing) existing.count += 1;
    else pipelineMap.set(o.status_label, { label: o.status_label, count: 1, statusType: o.status_type });
  }

  return {
    offerId,
    offerName,
    isLive: true,
    isDemo: false,
    range,
    rangeSupported: true,
    asOf: new Date().toISOString(),
    cashCollectedCents,
    contractValueCents,
    totalLeads: leads.length,
    aovCents: closedOnly.length > 0 ? Math.round(closedOnlyValueCents / closedOnly.length) : 0,
    callsBooked: booked.length,
    bookingRatePct: leads.length > 0 ? (booked.length / leads.length) * 100 : 0,
    reschedules: rescheduled.length,
    showedCount: null,
    showRatePct: null,
    closedCount: won.length,
    closeRatePct: won.length + lost.length > 0 ? (won.length / (won.length + lost.length)) * 100 : 0,
    ccplCents: leads.length > 0 ? Math.round(cashCollectedCents / leads.length) : null,
    pipeline: [...pipelineMap.values()].sort((a, b) => b.count - a.count),
    notConnected: false,
  };
}
