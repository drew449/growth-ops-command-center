import "server-only";
import type { MetricOverlay } from "./types-shared";

// Best-effort adapter for Wistia's Stats API (https://wistia.com/support/developers/data-api).
// Auth: Bearer token (Settings -> API Access in Wistia).
// Requires WISTIA_API_TOKEN and WISTIA_MEDIA_IDS (comma-separated Wistia
// media hashed IDs for the VSL video(s) — find these in the video's
// embed code or the Wistia media URL).
//
// NOT TESTED against a real Wistia account in this pass (no credentials
// available) — field names below match Wistia's documented Stats response
// shape as of this writing, but verify against a real response before
// trusting these numbers, especially `engagement` (Wistia returns this as
// a 0-1 fraction representing average % of the video watched).
export async function getWistiaFunnelMetrics(): Promise<MetricOverlay> {
  const token = process.env.WISTIA_API_TOKEN;
  const mediaIdsRaw = process.env.WISTIA_MEDIA_IDS;
  if (!token || !mediaIdsRaw) throw new Error("WISTIA_API_TOKEN / WISTIA_MEDIA_IDS are not set");

  const mediaIds = mediaIdsRaw.split(",").map((s) => s.trim()).filter(Boolean);

  let totalLoads = 0;
  let totalPlays = 0;
  let weightedEngagement = 0;

  for (const mediaId of mediaIds) {
    const res = await fetch(`https://api.wistia.com/v1/stats/medias/${mediaId}.json`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Wistia API error ${res.status} for media ${mediaId}: ${await res.text()}`);

    const json = (await res.json()) as {
      stats: { load_count: number; play_count: number; engagement: number };
    };
    totalLoads += json.stats.load_count ?? 0;
    totalPlays += json.stats.play_count ?? 0;
    weightedEngagement += (json.stats.engagement ?? 0) * (json.stats.load_count ?? 0);
  }

  const playRate = totalLoads > 0 ? (totalPlays / totalLoads) * 100 : 0;
  const engagementRate = totalLoads > 0 ? (weightedEngagement / totalLoads) * 100 : 0;

  return {
    vsl_page_visits: { status: "best_effort", value: totalLoads },
    vsl_play_rate: { status: "best_effort", value: playRate },
    vsl_engagement_rate: { status: "best_effort", value: engagementRate },
  };
}
