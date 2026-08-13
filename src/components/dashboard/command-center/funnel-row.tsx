import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { CommandCenterSnapshot } from "@/lib/data/command-center/types";

function Step({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 p-2.5 dark:border-neutral-800">
      <p className="mb-1 text-[11px] text-neutral-500 dark:text-neutral-400">{label}</p>
      <p className="text-base font-semibold text-neutral-900 dark:text-white">{value}</p>
      {sub ? <p className="mt-0.5 text-[11px] text-neutral-400">{sub}</p> : null}
    </div>
  );
}

export function FunnelRow({ snapshot }: { snapshot: CommandCenterSnapshot }) {
  const s = snapshot;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      <Step label="Total leads" value={s.totalLeads != null ? formatNumber(s.totalLeads) : "—"} />
      <Step
        label="Calls booked"
        value={s.callsBooked != null ? formatNumber(s.callsBooked) : "—"}
        sub={s.bookingRatePct != null ? `${formatPercent(s.bookingRatePct)} rate` : undefined}
      />
      <Step label="Reschedules" value={s.reschedules != null ? formatNumber(s.reschedules) : "—"} />
      <Step
        label="Showed"
        value={s.showedCount != null ? formatNumber(s.showedCount) : "Not tracked"}
        sub={s.showRatePct != null ? `${formatPercent(s.showRatePct)} rate` : undefined}
      />
      <Step
        label="Closed"
        value={s.closedCount != null ? formatNumber(s.closedCount) : "—"}
        sub={s.closeRatePct != null ? `${formatPercent(s.closeRatePct)} close rate` : undefined}
      />
      <Step label="Cash / lead (CCPL)" value={s.ccplCents != null ? formatCurrency(s.ccplCents) : "—"} />
    </div>
  );
}
