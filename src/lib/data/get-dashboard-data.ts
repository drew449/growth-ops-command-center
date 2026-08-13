import "server-only";
import { seedSnapshot } from "./adapters/seed";
import { demoSnapshot } from "./adapters/demo";
import { getCloseSnapshot } from "./adapters/close";
import { getGoHighLevelSnapshot } from "./adapters/gohighlevel";
import { getAirtableSnapshot } from "./adapters/airtable";
import { getClient, defaultClientId } from "./clients";
import type { DashboardSnapshot } from "./types";

// Central place the UI asks for data, scoped to one client's dashboard.
// Each ClientConfig (see clients.ts) points at a `source`; this function
// picks the matching adapter, with graceful fallback to seeded data if a
// live call fails or no credentials are configured yet.
export async function getDashboardSnapshot(clientId?: string): Promise<DashboardSnapshot> {
  const client = getClient(clientId ?? defaultClientId()) ?? getClient(defaultClientId())!;

  switch (client.source) {
    case "close":
      if (process.env.CLOSE_API_KEY) {
        try {
          return await getCloseSnapshot();
        } catch (err) {
          console.error(`Live Close fetch failed for client ${client.id}, falling back to seed data:`, err);
        }
      }
      return seedSnapshot;

    case "gohighlevel":
      if (process.env.GHL_API_KEY && process.env.GHL_LOCATION_ID) {
        try {
          return await getGoHighLevelSnapshot();
        } catch (err) {
          console.error(`Live GoHighLevel fetch failed for client ${client.id}:`, err);
        }
      }
      return { ...seedSnapshot, sourceLabel: `${client.name} — GoHighLevel not yet connected`, isLive: false };

    case "airtable":
      if (process.env.AIRTABLE_TOKEN && process.env.AIRTABLE_BASE_ID) {
        try {
          return await getAirtableSnapshot();
        } catch (err) {
          console.error(`Live Airtable fetch failed for client ${client.id}:`, err);
        }
      }
      return { ...seedSnapshot, sourceLabel: `${client.name} — Airtable not yet connected`, isLive: false };

    case "demo":
    default:
      return demoSnapshot;
  }
}
