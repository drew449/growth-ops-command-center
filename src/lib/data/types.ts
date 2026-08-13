// Normalized domain types. Every CRM adapter (Close, GoHighLevel, Airtable, ...)
// maps its own data shape into these types, so the UI never needs to know
// which source a given metric came from.

export type OpportunityStatusType = "active" | "won" | "lost";

export interface MonthlyRevenuePoint {
  /** ISO date for the first day of the month, e.g. "2026-05-01" */
  month: string;
  wonCents: number;
  lostCents: number;
  wonCount: number;
  lostCount: number;
}

export interface FunnelStage {
  id: string;
  label: string;
  count: number;
  /** Rough ordering hint for display; lower = earlier in the funnel */
  order: number;
}

export interface RepPerformance {
  userId: string;
  name: string;
  wonCount: number;
  wonCents: number;
  lostCount: number;
  activeCount: number;
}

export interface CampaignPerformance {
  campaign: string;
  leadCount: number;
}

export interface DashboardSnapshot {
  /** Human-readable source label, e.g. "Close CRM — Juliano Massarelli" */
  sourceLabel: string;
  /** Whether this snapshot came from a live API call vs. a seeded/demo dataset */
  isLive: boolean;
  /** ISO timestamp for when this snapshot was generated */
  asOf: string;

  totals: {
    leadCount: number;
    opportunityCount: number;
    wonCount: number;
    lostCount: number;
    activeCount: number;
    wonRevenueCents: number;
    lostRevenueCents: number;
    activePipelineCents: number;
  };

  revenueByMonth: MonthlyRevenuePoint[];
  leadFunnel: FunnelStage[];
  reps: RepPerformance[];
  campaigns: CampaignPerformance[];
}

export interface DataAdapter {
  id: string;
  label: string;
  getSnapshot(): Promise<DashboardSnapshot>;
}
