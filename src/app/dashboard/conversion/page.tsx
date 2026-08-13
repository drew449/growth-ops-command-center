import { getDashboardSnapshot } from "@/lib/data/get-dashboard-data";
import { getEffectiveClientId } from "@/lib/data/selected-client";
import { MetricCard } from "@/components/dashboard/metric-card";
import { FunnelBars } from "@/components/dashboard/funnel-bars";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber, formatPercent } from "@/lib/utils";
import { Target, XCircle, CheckCircle2 } from "lucide-react";

export default async function ConversionPage() {
  const clientId = await getEffectiveClientId();
  const snapshot = await getDashboardSnapshot(clientId);
  const { totals, leadFunnel } = snapshot;

  const winRate = totals.wonCount + totals.lostCount > 0
    ? (totals.wonCount / (totals.wonCount + totals.lostCount)) * 100
    : 0;

  const lossReasons = leadFunnel.filter((s) =>
    ["NGMI", "Opt-Out", "Did Not Close", "Unresponsive", "No-Show", "DO NOT CONTACT"].includes(s.label)
  );

  const dealStages = [
    { id: "won", label: "Won", count: totals.wonCount, order: 1 },
    { id: "lost", label: "Lost", count: totals.lostCount, order: 2 },
    { id: "active", label: "Active / open", count: totals.activeCount, order: 3 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Conversion</h2>
        <p className="text-sm text-neutral-500">How leads move through the pipeline, and where they fall out.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Win rate" value={formatPercent(winRate)} icon={Target} />
        <MetricCard label="Deals won" value={formatNumber(totals.wonCount)} icon={CheckCircle2} />
        <MetricCard label="Deals lost" value={formatNumber(totals.lostCount)} icon={XCircle} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Opportunity outcomes</CardTitle>
          </CardHeader>
          <CardContent>
            <FunnelBars stages={dealStages} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top drop-off reasons (lead status)</CardTitle>
          </CardHeader>
          <CardContent>
            <FunnelBars stages={lossReasons} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
