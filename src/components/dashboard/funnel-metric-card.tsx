import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { FunnelMetric, MetricStatus } from "@/lib/data/funnel-types";

const STATUS_META: Record<MetricStatus, { label: string; tone: "green" | "blue" | "amber" | "neutral" }> = {
  live: { label: "Live", tone: "green" },
  seeded: { label: "Real snapshot", tone: "blue" },
  best_effort: { label: "Best effort", tone: "amber" },
  not_connected: { label: "Not connected", tone: "neutral" },
  manual: { label: "Manual", tone: "neutral" },
  not_tracked: { label: "Not yet tracked", tone: "neutral" },
};

function formatValue(metric: FunnelMetric): string {
  if (metric.value === null) return "—";
  switch (metric.format) {
    case "currency":
      return formatCurrency(Math.round(metric.value * 100), { compact: metric.value >= 10000 });
    case "percent":
      return formatPercent(metric.value);
    case "rating":
      return `${metric.value.toFixed(1)} / 5`;
    case "number":
    default:
      return formatNumber(Math.round(metric.value));
  }
}

export function FunnelMetricCard({ metric }: { metric: FunnelMetric }) {
  const statusMeta = STATUS_META[metric.status];
  const hasValue = metric.value !== null;

  return (
    <Card className="p-4">
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{metric.label}</p>
        <Badge tone={statusMeta.tone} className="shrink-0">{statusMeta.label}</Badge>
      </div>
      <p
        className={
          hasValue
            ? "text-xl font-semibold tracking-tight text-neutral-900 dark:text-white"
            : "text-xl font-semibold tracking-tight text-neutral-300 dark:text-neutral-700"
        }
      >
        {formatValue(metric)}
      </p>
      <p className="mt-2 text-xs leading-snug text-neutral-500">{metric.description}</p>
      <p className="mt-1 text-[11px] uppercase tracking-wide text-neutral-400">{metric.source}</p>
    </Card>
  );
}
