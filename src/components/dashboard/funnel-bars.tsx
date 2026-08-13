import { formatNumber } from "@/lib/utils";
import type { FunnelStage } from "@/lib/data/types";

export function FunnelBars({ stages, limit }: { stages: FunnelStage[]; limit?: number }) {
  const sorted = [...stages].sort((a, b) => b.count - a.count).slice(0, limit ?? stages.length);
  const max = Math.max(...sorted.map((s) => s.count), 1);

  return (
    <div className="space-y-3">
      {sorted.map((stage) => (
        <div key={stage.id}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="text-neutral-700 dark:text-neutral-300">{stage.label}</span>
            <span className="font-medium text-neutral-900 dark:text-white">{formatNumber(stage.count)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-neutral-900 dark:bg-white"
              style={{ width: `${(stage.count / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
