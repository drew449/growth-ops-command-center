import type { MetricStatus } from "../funnel-types";

export type MetricOverlay = Record<string, { status: MetricStatus; value: number }>;
