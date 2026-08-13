import { getDashboardSnapshot } from "@/lib/data/get-dashboard-data";
import { getEffectiveClientId } from "@/lib/data/selected-client";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "@/components/dashboard/metric-card";
import { formatCurrency, formatMonthLabel, formatNumber } from "@/lib/utils";
import { DollarSign, TrendingDown, Briefcase } from "lucide-react";

export default async function RevenuePage() {
  const clientId = await getEffectiveClientId();
  const snapshot = await getDashboardSnapshot(clientId);
  const { totals, revenueByMonth } = snapshot;

  const netCents = totals.wonRevenueCents;
  const avgDealCents = totals.wonCount > 0 ? Math.round(totals.wonRevenueCents / totals.wonCount) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Revenue</h2>
        <p className="text-sm text-neutral-500">Closed-won revenue, lost value, and open pipeline.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total won revenue" value={formatCurrency(netCents)} icon={DollarSign} />
        <MetricCard label="Average deal size" value={formatCurrency(avgDealCents)} icon={Briefcase} />
        <MetricCard label="Lost value" value={formatCurrency(totals.lostRevenueCents)} icon={TrendingDown} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Won vs. lost value by month</CardTitle>
        </CardHeader>
        <CardContent>
          <RevenueChart data={revenueByMonth} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Monthly detail</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500 dark:border-neutral-800">
                  <th className="py-2 pr-4 font-medium">Month</th>
                  <th className="py-2 pr-4 font-medium">Won revenue</th>
                  <th className="py-2 pr-4 font-medium">Deals won</th>
                  <th className="py-2 pr-4 font-medium">Lost value</th>
                  <th className="py-2 font-medium">Deals lost</th>
                </tr>
              </thead>
              <tbody>
                {revenueByMonth.map((m) => (
                  <tr key={m.month} className="border-b border-neutral-100 last:border-0 dark:border-neutral-900">
                    <td className="py-2.5 pr-4 font-medium text-neutral-900 dark:text-white">{formatMonthLabel(m.month)}</td>
                    <td className="py-2.5 pr-4 text-neutral-700 dark:text-neutral-300">{formatCurrency(m.wonCents)}</td>
                    <td className="py-2.5 pr-4 text-neutral-700 dark:text-neutral-300">{formatNumber(m.wonCount)}</td>
                    <td className="py-2.5 pr-4 text-neutral-700 dark:text-neutral-300">{formatCurrency(m.lostCents)}</td>
                    <td className="py-2.5 text-neutral-700 dark:text-neutral-300">{formatNumber(m.lostCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
