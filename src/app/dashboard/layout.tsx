import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { permissionsForRole } from "@/lib/auth/roles";
import { getDashboardSnapshot } from "@/lib/data/get-dashboard-data";
import { getEffectiveClientId, listSwitchableClients } from "@/lib/data/selected-client";
import { getClient } from "@/lib/data/clients";
import { DashboardNav } from "@/components/dashboard/nav";
import { ClientSwitcher } from "@/components/dashboard/client-switcher";
import { Badge } from "@/components/ui/badge";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const permissions = permissionsForRole(session.role);
  const clientId = await getEffectiveClientId();
  const client = getClient(clientId);
  const snapshot = await getDashboardSnapshot(clientId);
  const canSwitchClient = session.role !== "client";

  return (
    <div className="flex min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <aside className="hidden w-60 shrink-0 border-r border-neutral-200 md:block dark:border-neutral-800">
        <DashboardNav canViewReps={permissions.canViewReps} roleLabel={permissions.roleLabel} userName={session.name} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-neutral-200 bg-white px-6 py-3 dark:border-neutral-800 dark:bg-neutral-950">
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-neutral-900 dark:text-white">
              {client?.name ?? "Dashboard"}
              {client?.isDemo ? <span className="ml-2 align-middle"><Badge tone="blue">Demo client</Badge></span> : null}
            </h1>
            <p className="truncate text-xs text-neutral-500">{snapshot.sourceLabel}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {canSwitchClient ? (
              <ClientSwitcher clients={listSwitchableClients()} selectedId={clientId} />
            ) : null}
            <Badge tone={snapshot.isLive ? "green" : "amber"}>{snapshot.isLive ? "Live data" : "Demo data"}</Badge>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
