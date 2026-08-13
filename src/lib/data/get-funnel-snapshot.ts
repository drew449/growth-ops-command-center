import "server-only";
import { BASE_METRICS } from "./funnel/base-metrics";
import { closeFunnelSeed, getCloseFunnelMetrics } from "./funnel/close";
import { getWistiaFunnelMetrics } from "./funnel/wistia";
import { getTypeformFunnelMetrics } from "./funnel/typeform";
import { getInstagramFunnelMetrics } from "./funnel/instagram";
import { getTikTokFunnelMetrics } from "./funnel/tiktok";
import { getAirtableFunnelMetrics } from "./funnel/airtable-funnel";
import { getClient, defaultClientId } from "./clients";
import { getConnection } from "./connections";
import type { FunnelSnapshot } from "./funnel-types";
import type { MetricOverlay } from "./funnel/types-shared";

// Assembles the full 24-metric funnel by starting from the spec-defined
// base list (everything defaults to "not connected") and layering real
// values on top from whichever adapters have credentials configured.
// Only the Close CRM overlay is guaranteed real today (either a live pull
// or the 2026-08-13 seed); every other overlay only appears once its env
// vars are set, and is clearly marked "best_effort" until someone verifies
// it against a live account.
// The funnel spec was defined around one specific business (the Close CRM
// client), so — unlike the generic CRM dashboard pages — this view is only
// fully populated for that client. Other clients see the same funnel
// structure with everything (including Close-sourced metrics) marked "not
// connected", rather than confusingly showing one client's Close numbers
// under a different client's name.
export async function getFunnelSnapshot(clientId?: string): Promise<FunnelSnapshot> {
  const client = getClient(clientId ?? defaultClientId());
  const overlays: MetricOverlay[] = [];

  const closeCreds = client ? getConnection<{ type: "close"; apiKey: string }>(client.id, "close") : undefined;
  const closeApiKey = closeCreds?.apiKey ?? (client?.id === "juliano-massarelli" ? process.env.CLOSE_API_KEY : undefined);
  if (client && !client.isDemo && closeApiKey) {
    try {
      overlays.push(await getCloseFunnelMetrics({ apiKey: closeApiKey }));
    } catch (err) {
      console.error("Live Close funnel fetch failed, falling back to seed:", err);
      if (client.id === "juliano-massarelli") overlays.push(closeFunnelSeed);
    }
  } else if (client?.id === "juliano-massarelli") {
    overlays.push(closeFunnelSeed);
  }

  // NOTE: the optional adapters below (Wistia/Typeform/Meta/TikTok/Airtable)
  // aren't namespaced per client yet — there's only one real client today,
  // so a single set of env vars is enough. If/when a second client needs
  // its own funnel sources, these will need a `client.id`-prefixed env
  // lookup (or a per-client credentials store) the same way clients.ts
  // already separates CRM sources.
  const optionalAdapters: [boolean, () => Promise<MetricOverlay>][] = [
    [!!(process.env.WISTIA_API_TOKEN && process.env.WISTIA_MEDIA_IDS), getWistiaFunnelMetrics],
    [!!(process.env.TYPEFORM_TOKEN && process.env.TYPEFORM_FORM_ID), getTypeformFunnelMetrics],
    [!!(process.env.META_ACCESS_TOKEN && process.env.META_IG_USER_ID), getInstagramFunnelMetrics],
    [!!process.env.TIKTOK_ACCESS_TOKEN, getTikTokFunnelMetrics],
    [!!(process.env.AIRTABLE_FUNNEL_TOKEN && process.env.AIRTABLE_FUNNEL_BASE_ID), getAirtableFunnelMetrics],
  ];

  for (const [enabled, fetcher] of optionalAdapters) {
    if (!enabled) continue;
    try {
      overlays.push(await fetcher());
    } catch (err) {
      console.error("Optional funnel adapter failed:", err);
    }
  }

  const merged = new Map(BASE_METRICS.map((m) => [m.id, { ...m }]));
  for (const overlay of overlays) {
    for (const [id, { status, value }] of Object.entries(overlay)) {
      const existing = merged.get(id);
      if (existing) merged.set(id, { ...existing, status, value });
    }
  }

  return {
    asOf: new Date().toISOString(),
    metrics: [...merged.values()],
  };
}
