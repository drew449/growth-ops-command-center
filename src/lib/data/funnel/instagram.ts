import "server-only";
import type { MetricOverlay } from "./types-shared";

// Best-effort adapter for Instagram content via the Meta Graph API
// (https://developers.facebook.com/docs/instagram-api). Requires an
// Instagram professional account linked to a Facebook Page, and a
// long-lived access token with instagram_basic + instagram_manage_insights
// permissions.
// Requires META_ACCESS_TOKEN and META_IG_USER_ID (the Instagram Business
// Account ID, not the @handle).
//
// NOT TESTED against a real Meta account in this pass. Two known rough
// edges to check once connected:
// 1. Reels vs. feed posts vs. Stories expose different insight metrics
//    (`plays`/`views` vs. `impressions`) — this sums whatever the API
//    returns per media type, but Meta's metric names have shifted across
//    Graph API versions, so verify against the API version you're on.
// 2. Stories expire after 24h and won't appear in a simple /media list
//    call after that window — an account-level insights endpoint may be
//    more reliable for a "views this period" number than summing media.
const GRAPH_VERSION = "v21.0";

interface IgMedia {
  id: string;
  media_product_type: string; // "FEED" | "REELS" | "STORY" | ...
  timestamp: string;
}

export async function getInstagramFunnelMetrics(): Promise<MetricOverlay> {
  const token = process.env.META_ACCESS_TOKEN;
  const igUserId = process.env.META_IG_USER_ID;
  if (!token || !igUserId) throw new Error("META_ACCESS_TOKEN / META_IG_USER_ID are not set");

  const accountRes = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}?fields=followers_count&access_token=${token}`,
    { cache: "no-store" }
  );
  if (!accountRes.ok) throw new Error(`Meta Graph API error ${accountRes.status}: ${await accountRes.text()}`);
  const account = (await accountRes.json()) as { followers_count: number };

  // Last 30 days of media, then per-media insights for views/plays.
  const since = Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000);
  const mediaRes = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/media?fields=id,media_product_type,timestamp&since=${since}&limit=100&access_token=${token}`,
    { cache: "no-store" }
  );
  if (!mediaRes.ok) throw new Error(`Meta Graph API error ${mediaRes.status}: ${await mediaRes.text()}`);
  const mediaJson = (await mediaRes.json()) as { data: IgMedia[] };

  let totalViews = 0;
  for (const media of mediaJson.data) {
    const metric = media.media_product_type === "REELS" ? "plays" : "impressions";
    const insightsRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${media.id}/insights?metric=${metric}&access_token=${token}`,
      { cache: "no-store" }
    );
    if (!insightsRes.ok) continue; // some media types don't support insights; skip rather than fail the batch
    const insightsJson = (await insightsRes.json()) as { data: { values: { value: number }[] }[] };
    totalViews += insightsJson.data?.[0]?.values?.[0]?.value ?? 0;
  }

  return {
    ig_views: { status: "best_effort", value: totalViews },
    ig_followers: { status: "best_effort", value: account.followers_count },
  };
}
