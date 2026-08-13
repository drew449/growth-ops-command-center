// Models the full marketing-to-sales funnel as specified by the agency:
// Content -> VSL/Applications -> Calls/Booking -> Closing/Sales.
// Every row in that spec becomes one FunnelMetric here, regardless of
// whether it's live, best-effort, or not yet connected — so the UI can
// render the whole funnel and be honest about what's real.

export type FunnelStageId = "content" | "vsl_applications" | "calls_booking" | "closing_sales";

export const FUNNEL_STAGES: { id: FunnelStageId; label: string; color: string }[] = [
  { id: "content", label: "Content", color: "amber" },
  { id: "vsl_applications", label: "VSL & Applications", color: "blue" },
  { id: "calls_booking", label: "Calls & Booking", color: "green" },
  { id: "closing_sales", label: "Closing & Sales", color: "red" },
];

export type MetricStatus =
  | "live" // real data, fetched from the source at request time
  | "seeded" // real data, but from a baked-in snapshot rather than a live call
  | "best_effort" // adapter is built and would run if credentials were added, but hasn't been tested against a real account
  | "not_connected" // no adapter / no credentials yet
  | "manual" // inherently a human input, not something an API provides
  | "not_tracked"; // agency doesn't track this yet, per their own spec

export type MetricFormat = "number" | "currency" | "percent" | "rating";

export interface FunnelMetric {
  id: string;
  stage: FunnelStageId;
  label: string;
  /** The formula/definition, shown as a tooltip-style description */
  description: string;
  source: string;
  status: MetricStatus;
  format: MetricFormat;
  /** null when status is not_connected / manual / not_tracked and no value exists yet */
  value: number | null;
}

export interface FunnelSnapshot {
  asOf: string;
  metrics: FunnelMetric[];
}
