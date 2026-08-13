import { Card } from "@/components/ui/card";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { CommandCenterSnapshot } from "@/lib/data/command-center/types";

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="mb-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">{label}</p>
      <p className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">{value}</p>
    </Card>
  );
}

export function KpiCards({ snapshot }: { snapshot: CommandCenterSnapshot }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Cell label="Cash collected" value={snapshot.cashCollectedCents != null ? formatCurrency(snapshot.cashCollectedCents, { compact: true }) : "—"} />
      <Cell label="Contract value" value={snapshot.contractValueCents != null ? formatCurrency(snapshot.contractValueCents, { compact: true }) : "—"} />
      <Cell label="Total leads" value={snapshot.totalLeads != null ? formatNumber(snapshot.totalLeads) : "—"} />
      <Cell label="Avg deal size" value={snapshot.aovCents != null ? formatCurrency(snapshot.aovCents) : "—"} />
    </div>
  );
}
