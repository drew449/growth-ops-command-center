import "server-only";
import { seedSnapshot } from "./adapters/seed";
import { demoSnapshot } from "./adapters/demo";
import { getCloseSnapshot } from "./adapters/close";
import { getGoHighLevelSnapshot } from "./adapters/gohighlevel";
import { getAirtableSnapshot } from "./adapters/airtable";
import { getClient, defaultClientId } from "./clients";
import { getConnection } from "./connections";
import type { AirtableClientCredentials } from "./adapters/airtable";
import type { DashboardSnapshot } from "./types";

// Central place the UI asks for data, scoped to one offer's dashboard.
// Checks for a per-offer connection (see connections.ts) first, falling
// back to the legacy global env vars for backward compatibility, then to
// seed/demo data. Powers the drill-down pages (revenue/leads/conversion/
// reps/campaigns) — the Command Center home page uses
// get-command-center-snapshot.ts instead.
export async function getDashboardSnapshot(clientId?: string): Promise<DashboardSnapshot> {
  const client = getClient(clientId ?? defaultClientId()) ?? getClient(defaultClientId())!;

  if (client.isDemo) return demoSnapshot;

  const closeCreds = getConnection<{ type: "close"; apiKey: string }>(client.id, "close");
  const closeApiKey = closeCreds?.apiKey ?? (client.id === "juliano-massarelli" ? process.env.CLOSE_API_KEY : undefined);
  if (closeApiKey) {
    try {
      return await getCloseSnapshot({ apiKey: closeApiKey });
    } catch (err) {
      console.error(`Live Close fetch failed for client ${client.id}, falling back:`, err);
    }
  }

  const airtableCreds = getConnection<{ type: "airtable" } & AirtableClientCredentials>(client.id, "airtable");
  if (airtableCreds) {
    try {
      return await getAirtableSnapshot(airtableCreds);
    } catch (err) {
      console.error(`Live Airtable fetch failed for client ${client.id}, falling back:`, err);
    }
  }

  const ghlCreds = getConnection<{ type: "gohighlevel"; apiKey: string; locationId: string }>(client.id, "gohighlevel");
  if (ghlCreds) {
    try {
      return await getGoHighLevelSnapshot(ghlCreds);
    } catch (err) {
      console.error(`Live GoHighLevel fetch failed for client ${client.id}, falling back:`, err);
    }
  }

  // Juliano's offer has a baked-in real snapshot even with nothing
  // connected; every other offer without a connection just shows demo data
  // shaped like this so the UI doesn't break, clearly labeled as such.
  if (client.id === "juliano-massarelli") return seedSnapshot;
  return { ...demoSnapshot, sourceLabel: `${client.name} — no data source connected yet`, isLive: false };
}
