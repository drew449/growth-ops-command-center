// The simplified, executive-facing view — deliberately smaller than the
// full-funnel model in lib/data/funnel-types.ts. Built from your Command
// Center reference: a handful of top-line numbers anyone at the agency can
// read at a glance, not a granular ops breakdown.

export type TimeRange = "today" | "week" | "month" | "all";

export interface PipelineStageCount {
  label: string;
  count: number;
  statusType: "active" | "won" | "lost";
}

export interface CommandCenterSnapshot {
  offerId: string;
  offerName: string;
  isLive: boolean;
  isDemo: boolean;
  range: TimeRange;
  /** false when this source only has real numbers for "all time" (e.g. the baked-in seed) */
  rangeSupported: boolean;
  asOf: string;

  cashCollectedCents: number | null;
  contractValueCents: number | null;
  totalLeads: number | null;
  aovCents: number | null;

  callsBooked: number | null;
  bookingRatePct: number | null;
  reschedules: number | null;
  showedCount: number | null;
  showRatePct: number | null;
  closedCount: number | null;
  closeRatePct: number | null;
  ccplCents: number | null;

  pipeline: PipelineStageCount[];

  /** true when this offer has no connections at all yet */
  notConnected: boolean;
}
