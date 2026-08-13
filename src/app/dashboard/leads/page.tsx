import { getDashboardSnapshot } from "@/lib/data/get-dashboard-data";
import { getEffectiveClientId } from "@/lib/data/selected-client";
import { FunnelBars } from "@/components/dashboard/funnel-bars";
import { MetricCard } from "@/components/dashboard/metric-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber, formatPercent } from "@/lib/utils";
import { Users, PhoneCall, CalendarCheck } from "lucide-react";

export default async function LeadsPage() {
  const clientId = await getEffectiveClientId();
  const snapshot = await getDashboardSnapshot(clientId);
  const { totals, leadFunnel } = snapshot;

  const contacted = leadFunnel.find((s) => s.label === "Contacted")?.count ?? 0;
  const booked = leadFunnel.find((s) => s.label === "Booked")?.count ?? 0;
  const contactRate = totals.leadCount > 0 ? (contacted / totals.leadCount) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Leads</h2>
        <p className="text-sm text-neutral-500">Volume and where leads sit in the funnel today.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total leads" value={formatNumber(totals.leadCount)} icon={Users} />
        <MetricCard
          label="Contacted"
          value={formatNumber(contacted)}
          sublabel={`${formatPercent(contactRate)} of all leads`}
          icon={PhoneCall}
        />
        <MetricCard label="Booked calls" value={formatNumber(booked)} icon={CalendarCheck} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Full lead status breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <FunnelBars stages={leadFunnel} />
        </CardContent>
      </Card>
    </div>
  );
}
