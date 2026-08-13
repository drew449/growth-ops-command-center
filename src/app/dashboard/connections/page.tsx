import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { permissionsForRole } from "@/lib/auth/roles";
import { listClients } from "@/lib/data/clients";
import { listConnectionsForOffer, getConnection } from "@/lib/data/connections";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  addOfferAction,
  saveCloseConnectionAction,
  saveAirtableConnectionAction,
  removeConnectionAction,
} from "./actions";

function mask(value: string): string {
  if (value.length <= 6) return "••••••";
  return `${value.slice(0, 3)}••••${value.slice(-4)}`;
}

export default async function ConnectionsPage() {
  const session = await getSession();
  const permissions = permissionsForRole(session!.role);
  if (!permissions.canViewReps) redirect("/dashboard");

  const offers = listClients();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Connections</h2>
        <p className="text-sm text-neutral-500">
          Every offer pulls from its own Close and/or Airtable account. Connect them here — no code changes needed.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add an offer</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={addOfferAction} className="flex gap-2">
            <input
              name="name"
              required
              placeholder="Offer or client name"
              className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-white"
            />
            <Button type="submit">Add offer</Button>
          </form>
        </CardContent>
      </Card>

      {offers.map((offer) => {
        const connections = listConnectionsForOffer(offer.id);
        const closeConn = getConnection<{ type: "close"; apiKey: string }>(offer.id, "close");
        const airtableConn = getConnection<{ type: "airtable"; token: string; baseId: string }>(offer.id, "airtable");

        return (
          <Card key={offer.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{offer.name}</CardTitle>
              {offer.isDemo ? <Badge tone="blue">Demo</Badge> : null}
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">Close CRM</p>
                {closeConn ? (
                  <div className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="font-mono text-xs text-neutral-600 dark:text-neutral-300">{mask(closeConn.apiKey)}</span>
                    <form action={removeConnectionAction}>
                      <input type="hidden" name="offerId" value={offer.id} />
                      <input type="hidden" name="sourceType" value="close" />
                      <Button variant="ghost" type="submit" className="h-7 px-2 text-xs">Remove</Button>
                    </form>
                  </div>
                ) : (
                  <form action={saveCloseConnectionAction} className="flex gap-2">
                    <input type="hidden" name="offerId" value={offer.id} />
                    <input
                      name="apiKey"
                      placeholder="Close API key"
                      className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-white"
                    />
                    <Button variant="secondary" type="submit">Connect</Button>
                  </form>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">Airtable</p>
                {airtableConn ? (
                  <div className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="font-mono text-xs text-neutral-600 dark:text-neutral-300">
                      {airtableConn.baseId} · {mask(airtableConn.token)}
                    </span>
                    <form action={removeConnectionAction}>
                      <input type="hidden" name="offerId" value={offer.id} />
                      <input type="hidden" name="sourceType" value="airtable" />
                      <Button variant="ghost" type="submit" className="h-7 px-2 text-xs">Remove</Button>
                    </form>
                  </div>
                ) : (
                  <form action={saveAirtableConnectionAction} className="grid grid-cols-2 gap-2">
                    <input type="hidden" name="offerId" value={offer.id} />
                    <input
                      name="token"
                      placeholder="Airtable personal access token"
                      className="col-span-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-white"
                    />
                    <input
                      name="baseId"
                      placeholder="Base ID (appXXXXXXXXXXXXXX)"
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-white"
                    />
                    <input
                      name="leadListTable"
                      placeholder="Lead List table name"
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-white"
                    />
                    <input
                      name="callOutcomeTable"
                      placeholder="Call Outcome table name"
                      className="col-span-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-white"
                    />
                    <Button variant="secondary" type="submit" className="col-span-2">Connect</Button>
                  </form>
                )}
              </div>

              {connections.length === 0 ? (
                <p className="text-xs text-neutral-500">No connections yet — this offer&apos;s dashboard will show as not connected.</p>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
