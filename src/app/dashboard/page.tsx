import Link from "next/link";
import { getFunnelSnapshot } from "@/lib/data/get-funnel-snapshot";
import { getEffectiveClientId } from "@/lib/data/selected-client";
import { FunnelBoard } from "@/components/dashboard/funnel-board";
import { Badge } from "@/components/ui/badge";

export default async function OverviewPage() {
  const clientId = await getEffectiveClientId();
  const snapshot = await getFunnelSnapshot(clientId);
  const connectedCount = snapshot.metrics.filter((m) => m.status === "live" || m.status === "seeded").length;
  const bestEffortCount = snapshot.metrics.filter((m) => m.status === "best_effort").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Full funnel</h2>
          <p className="text-sm text-neutral-500">Content → VSL &amp; Applications → Calls &amp; Booking → Closing &amp; Sales</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <Badge tone="green">{connectedCount} live</Badge>
          {bestEffortCount > 0 ? <Badge tone="amber">{bestEffortCount} best-effort</Badge> : null}
          <Badge tone="neutral">{snapshot.metrics.length - connectedCount - bestEffortCount} not connected</Badge>
        </div>
      </div>

      <FunnelBoard snapshot={snapshot} />

      <p className="text-xs text-neutral-500">
        Deeper drill-downs for revenue, the lead funnel, conversion, and rep performance are still available in the
        sidebar — this view is the full funnel at a glance. See{" "}
        <Link href="/dashboard/revenue" className="underline underline-offset-2">Revenue</Link>,{" "}
        <Link href="/dashboard/leads" className="underline underline-offset-2">Leads</Link>, and{" "}
        <Link href="/dashboard/conversion" className="underline underline-offset-2">Conversion</Link> for more detail
        on the metrics already backed by Close CRM.
      </p>
    </div>
  );
}
