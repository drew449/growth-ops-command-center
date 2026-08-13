import "server-only";
import type { MetricOverlay } from "./types-shared";

// Best-effort adapter for the "Lead List" and "Call Outcome" Airtable
// tables referenced in the agency's funnel spec. NOT wired to any base
// right now — the only Airtable base currently connected to this workspace
// ("Salespeak") has a different schema (daily rep EOD rollups, not
// per-lead/per-call records), so it was deliberately not used here to
// avoid silently mapping the wrong data onto these metrics.
//
// Once the correct Airtable base is connected, set AIRTABLE_FUNNEL_TOKEN,
// AIRTABLE_FUNNEL_BASE_ID, and the table/field env vars below (they default
// to reasonable guesses — confirm against the real base schema, the same
// way lib/data/adapters/airtable.ts is configured per-client).
const API_BASE = "https://api.airtable.com/v0";
const PAGE_SIZE = 100;

interface AirtableRecord {
  id: string;
  createdTime: string;
  fields: Record<string, unknown>;
}

async function fetchAllRecords(token: string, baseId: string, table: string): Promise<AirtableRecord[]> {
  const results: AirtableRecord[] = [];
  let offset: string | undefined;
  for (let page = 0; page < 25; page++) {
    const url = new URL(`${API_BASE}/${baseId}/${encodeURIComponent(table)}`);
    url.searchParams.set("pageSize", String(PAGE_SIZE));
    if (offset) url.searchParams.set("offset", offset);
    const res = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`Airtable API error ${res.status}: ${await res.text()}`);
    const json = (await res.json()) as { records: AirtableRecord[]; offset?: string };
    results.push(...json.records);
    if (!json.offset) break;
    offset = json.offset;
  }
  return results;
}

function isToday(dateStr: string | undefined): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

export async function getAirtableFunnelMetrics(): Promise<MetricOverlay> {
  const token = process.env.AIRTABLE_FUNNEL_TOKEN;
  const baseId = process.env.AIRTABLE_FUNNEL_BASE_ID;
  if (!token || !baseId) throw new Error("AIRTABLE_FUNNEL_TOKEN / AIRTABLE_FUNNEL_BASE_ID are not set");

  const leadListTable = process.env.AIRTABLE_LEAD_LIST_TABLE ?? "Lead List";
  const callOutcomeTable = process.env.AIRTABLE_CALL_OUTCOME_TABLE ?? "Call Outcome";
  const showedField = process.env.AIRTABLE_SHOWED_FIELD ?? "Showed";
  const bookedDateField = process.env.AIRTABLE_DATE_OF_CALL_FIELD ?? "Date Of Call";
  const closedField = process.env.AIRTABLE_CLOSED_FIELD ?? "Closed";

  const [leads, calls] = await Promise.all([
    fetchAllRecords(token, baseId, leadListTable),
    fetchAllRecords(token, baseId, callOutcomeTable),
  ]);

  const setBooked = calls.filter((c) => isToday(c.createdTime)).length;
  const bookedSod = calls.filter((c) => isToday(c.fields[bookedDateField] as string | undefined)).length;
  const showedYes = calls.filter((c) => c.fields[showedField] === "Yes").length;
  const showedNo = calls.filter((c) => c.fields[showedField] === "No").length;
  const closedYes = calls.filter((c) => c.fields[showedField] === "Yes" && c.fields[closedField] === "Yes").length;

  const overlay: MetricOverlay = {
    leads: { status: "best_effort", value: leads.length },
    set_booked: { status: "best_effort", value: setBooked },
    booked_sod: { status: "best_effort", value: bookedSod },
    total_calls_show: { status: "best_effort", value: showedYes },
  };

  if (showedYes + showedNo > 0) {
    overlay.setting_show_up_rate = { status: "best_effort", value: (showedYes / (showedYes + showedNo)) * 100 };
  }
  if (showedYes > 0) {
    overlay.close_rate = { status: "best_effort", value: (closedYes / showedYes) * 100 };
  }

  return overlay;
}
