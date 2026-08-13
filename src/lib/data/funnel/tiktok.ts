import "server-only";
import type { MetricOverlay } from "./types-shared";

// Best-effort adapter for TikTok content via the TikTok Content Posting /
// Display API (https://developers.tiktok.com/doc/display-api-get-started).
// Auth: OAuth2 user access token (not a static API key) — TikTok tokens
// expire and require a refresh-token flow, which is NOT implemented here.
// Requires TIKTOK_ACCESS_TOKEN (a currently-valid access token) as a
// stand-in until real OAuth refresh is wired up.
//
// NOT TESTED against a real TikTok account in this pass. Biggest gap vs.
// the other adapters: TIKTOK_ACCESS_TOKEN will expire (typically within
// 24h) and this adapter has no way to refresh it — before relying on this
// for anything ongoing, add the refresh-token exchange
// (POST https://open.tiktokapis.com/v2/oauth/token/) and a place to persist
// the refreshed token.
export async function getTikTokFunnelMetrics(): Promise<MetricOverlay> {
  const token = process.env.TIKTOK_ACCESS_TOKEN;
  if (!token) throw new Error("TIKTOK_ACCESS_TOKEN is not set");

  const userRes = await fetch(
    "https://open.tiktokapis.com/v2/user/info/?fields=follower_count",
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
  );
  if (!userRes.ok) throw new Error(`TikTok API error ${userRes.status}: ${await userRes.text()}`);
  const userJson = (await userRes.json()) as { data: { user: { follower_count: number } } };

  let totalViews = 0;
  let cursor = 0;
  let hasMore = true;
  for (let page = 0; page < 10 && hasMore; page++) {
    const videoRes = await fetch("https://open.tiktokapis.com/v2/video/list/?fields=view_count", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ max_count: 20, cursor }),
      cache: "no-store",
    });
    if (!videoRes.ok) throw new Error(`TikTok API error ${videoRes.status}: ${await videoRes.text()}`);
    const videoJson = (await videoRes.json()) as {
      data: { videos: { view_count: number }[]; cursor: number; has_more: boolean };
    };
    totalViews += videoJson.data.videos.reduce((sum, v) => sum + (v.view_count ?? 0), 0);
    hasMore = videoJson.data.has_more;
    cursor = videoJson.data.cursor;
  }

  return {
    tiktok_views: { status: "best_effort", value: totalViews },
    tiktok_followers: { status: "best_effort", value: userJson.data.user.follower_count },
  };
}
