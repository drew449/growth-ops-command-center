import Link from "next/link";
import { getCommandCenterSnapshot } from "@/lib/data/get-command-center-snapshot";
import { getEffectiveClientId } from "@/lib/data/selected-client";
import { getSession } from "@/lib/auth/session";
import { permissionsForRole } from "@/lib/auth/roles";
import { TimeRangeTabs } from "@/components/dashboard/command-center/time-range-tabs";
import { KpiCards } from "@/components/dashboard/command-center/kpi-cards";
import { FunnelRow } from "@/components/dashboard/command-center/funnel-row";
import { PipelineList } from "@/components/dashboard/command-center/pipeline-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TimeRange } from "@/lib/data/command-center/types";

function isTimeRange(v: string | undefined): v is TimeRange {
  return v === "today" || v === "week" || v === "month" || v === "all";
}

export default async function CommandCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const params = await searchParams;
  const range: TimeRange = isTimeRange(params.range) ? params.range : "all";

  const session = await getSession();
  const permissions = permissionsForRole(session!.role);
  const clientId = await getEffectiveClientId();
  const snapshot = await getCommandCenterSnapshot(clientId, range);

  if (snapshot.notConnected) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">{snapshot.offerName}</h2>
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">No data source connected yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
              This offer doesn&apos;t have a Close, Airtable, or Sheets connection yet.
            </p>
            {permissions.canViewReps ? (
              <Link
                href="/dashboard/connections"
                className="mt-4 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
              >
                Connect a data source
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">{snapshot.offerName}</h2>
          <p className="text-sm text-neutral-500">
            {snapshot.isLive ? "Live from Close" : snapshot.isDemo ? "Fictional demo data" : "Real snapshot"} · updated{" "}
            {new Date(snapshot.asOf).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </p>
        </div>
        <TimeRangeTabs current={range} />
      </div>

      {!snapshot.rangeSupported ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-400">
          This offer is only showing real numbers for all time — connect it live for day/week/month breakdowns.
        </p>
      ) : null}

      <KpiCards snapshot={snapshot} />

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">Funnel</p>
        <FunnelRow snapshot={snapshot} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Close CRM pipeline</CardTitle>
          <Badge tone={snapshot.isLive ? "green" : "amber"}>{snapshot.isLive ? "Live" : "Snapshot"}</Badge>
        </CardHeader>
        <CardContent>
          <PipelineList stages={snapshot.pipeline} />
        </CardContent>
      </Card>

      <p className="text-xs text-neutral-500">
        Want the granular, stage-by-stage breakdown (content, VSL, applications) instead?{" "}
        <Link href="/dashboard/full-funnel" className="underline underline-offset-2">Open the full funnel view</Link>.
      </p>
    </div>
  );
}
