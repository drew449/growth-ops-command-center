import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { permissionsForRole } from "@/lib/auth/roles";
import { getDashboardSnapshot } from "@/lib/data/get-dashboard-data";
import { getEffectiveClientId } from "@/lib/data/selected-client";
import { RepTable } from "@/components/dashboard/rep-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function RepsPage() {
  const session = await getSession();
  const permissions = permissionsForRole(session!.role);
  if (!permissions.canViewReps) redirect("/dashboard");

  const clientId = await getEffectiveClientId();
  const snapshot = await getDashboardSnapshot(clientId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Rep performance</h2>
        <p className="text-sm text-neutral-500">Visible to Agency Admin and Agency Team roles only.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Leaderboard</CardTitle>
        </CardHeader>
        <CardContent>
          {snapshot.reps.length === 0 ? (
            <p className="text-sm text-neutral-500">No rep-level data available for this source yet.</p>
          ) : (
            <RepTable reps={snapshot.reps} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
