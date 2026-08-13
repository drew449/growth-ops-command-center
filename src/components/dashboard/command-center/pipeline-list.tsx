import { formatNumber } from "@/lib/utils";
import type { PipelineStageCount } from "@/lib/data/command-center/types";

const DOT: Record<string, string> = {
  active: "bg-amber-400",
  won: "bg-emerald-500",
  lost: "bg-red-400",
};

export function PipelineList({ stages }: { stages: PipelineStageCount[] }) {
  if (stages.length === 0) {
    return <p className="text-sm text-neutral-500">No pipeline data available for this offer yet.</p>;
  }
  return (
    <div>
      {stages.map((stage) => (
        <div key={stage.label} className="flex items-center justify-between border-b border-neutral-100 py-2 last:border-0 dark:border-neutral-900">
          <span className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
            <span className={`h-1.5 w-1.5 rounded-full ${DOT[stage.statusType]}`} />
            {stage.label}
          </span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">{formatNumber(stage.count)}</span>
        </div>
      ))}
    </div>
  );
}
