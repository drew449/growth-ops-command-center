export type SourceType = "close" | "gohighlevel" | "airtable" | "demo";

export interface ClientConfig {
  id: string;
  name: string;
  source: SourceType;
  /** Shown in the UI so nobody mistakes demo data for a real client */
  isDemo?: boolean;
}

// Registry of agency clients and which CRM/data tool backs each one's
// dashboard. Add a row here for every new client you onboard; the `source`
// field decides which adapter in lib/data/adapters/* answers
// getDashboardSnapshot() for that client. See get-dashboard-data.ts.
export const CLIENTS: ClientConfig[] = [
  {
    id: "juliano-massarelli",
    name: "Juliano Massarelli",
    source: "close",
  },
  {
    id: "demo-client",
    name: "Demo Client Co.",
    source: "demo",
    isDemo: true,
  },
];

export function getClient(id: string): ClientConfig | undefined {
  return CLIENTS.find((c) => c.id === id);
}

export function defaultClientId(): string {
  return CLIENTS[0].id;
}
