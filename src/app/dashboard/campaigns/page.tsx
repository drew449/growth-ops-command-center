import { getDashboardSnapshot } from "@/lib/data/get-dashboard-data";
import { getEffectiveClientId } from "@/lib/data/selected-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/utils";

export default async function CampaignsPage() {
  const clientId = await getEffectiveClientId();
  const snapshot = await getDashboardSnapshot(clientId);
  const { campaigns } = snapshot;
  const total = campaigns.reduce((sum, c) => sum + c.leadCount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Campaigns</h2>
        <p className="text-sm text-neutral-500">Lead volume by ad campaign, where attribution data is available.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Leads by campaign</CardTitle>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <p className="text-sm text-neutral-500">No campaign attribution data available for this source yet.</p>
          ) : (
            <div className="space-y-3">
              {campaigns.map((c) => (
                <div key={c.campaign}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-neutral-700 dark:text-neutral-300">{c.campaign}</span>
                    <span className="font-medium text-neutral-900 dark:text-white">{formatNumber(c.leadCount)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div
                      className="h-full rounded-full bg-neutral-900 dark:bg-white"
                      style={{ width: `${total > 0 ? (c.leadCount / total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="pt-2 text-xs text-neutral-500">
                Most leads in this account aren&apos;t tagged with a campaign name today — connecting an ad
                platform (Meta/Google) or enriching GoHighLevel/Airtable data with campaign IDs will make
                this view much more useful.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
