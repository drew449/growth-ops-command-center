import { FUNNEL_STAGES } from "@/lib/data/funnel-types";
import type { FunnelSnapshot } from "@/lib/data/funnel-types";
import { FunnelMetricCard } from "./funnel-metric-card";
import { cn } from "@/lib/utils";

const DOT_CLASSES: Record<string, string> = {
  amber: "bg-amber-400",
  blue: "bg-blue-500",
  green: "bg-emerald-500",
  red: "bg-red-500",
};

export function FunnelBoard({ snapshot }: { snapshot: FunnelSnapshot }) {
  return (
    <div className="space-y-8">
      {FUNNEL_STAGES.map((stage) => {
        const metrics = snapshot.metrics.filter((m) => m.stage === stage.id);
        return (
          <section key={stage.id}>
            <div className="mb-3 flex items-center gap-2">
              <span className={cn("h-2.5 w-2.5 rounded-full", DOT_CLASSES[stage.color])} />
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">{stage.label}</h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map((metric) => (
                <FunnelMetricCard key={metric.id} metric={metric} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
