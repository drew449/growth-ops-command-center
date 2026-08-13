import "server-only";
import { getClient } from "./clients";
import { getConnection } from "./connections";
import { closeCommandCenterSeed, getCloseCommandCenter } from "./command-center/close";
import type { CommandCenterSnapshot, TimeRange } from "./command-center/types";

const DEMO_SNAPSHOT: Omit<CommandCenterSnapshot, "range" | "rangeSupported"> = {
  offerId: "demo-client",
  offerName: "Demo Client Co.",
  isLive: false,
  isDemo: true,
  asOf: "2026-08-13T00:00:00Z",
  cashCollectedCents: 45_000_000,
  contractValueCents: 60_000_000,
  totalLeads: 1200,
  aovCents: 500_000,
  callsBooked: 90,
  bookingRatePct: 7.5,
  reschedules: 20,
  showedCount: 60,
  showRatePct: 66.7,
  closedCount: 90,
  closeRatePct: 30,
  ccplCents: 37_500,
  pipeline: [
    { label: "New Lead", count: 500, statusType: "active" },
    { label: "Booked", count: 90, statusType: "active" },
    { label: "Closed", count: 90, statusType: "won" },
    { label: "Lost", count: 210, statusType: "lost" },
  ],
  notConnected: false,
};

function notConnectedSnapshot(offerId: string, offerName: string, range: TimeRange): CommandCenterSnapshot {
  return {
    offerId,
    offerName,
    isLive: false,
    isDemo: false,
    range,
    rangeSupported: false,
    asOf: new Date().toISOString(),
    cashCollectedCents: null,
    contractValueCents: null,
    totalLeads: null,
    aovCents: null,
    callsBooked: null,
    bookingRatePct: null,
    reschedules: null,
    showedCount: null,
    showRatePct: null,
    closedCount: null,
    closeRatePct: null,
    ccplCents: null,
    pipeline: [],
    notConnected: true,
  };
}

export async function getCommandCenterSnapshot(offerId: string, range: TimeRange): Promise<CommandCenterSnapshot> {
  const offer = getClient(offerId);
  if (!offer) return notConnectedSnapshot(offerId, "Unknown offer", range);

  if (offer.isDemo) {
    return { ...DEMO_SNAPSHOT, range, rangeSupported: range === "all" };
  }

  const closeCreds = getConnection<{ type: "close"; apiKey: string }>(offerId, "close");
  const apiKey = closeCreds?.apiKey ?? (offerId === "juliano-massarelli" ? process.env.CLOSE_API_KEY : undefined);

  if (apiKey) {
    try {
      return await getCloseCommandCenter(offerId, offer.name, { apiKey }, range);
    } catch (err) {
      console.error(`Live Close command center fetch failed for ${offerId}, falling back:`, err);
    }
  }

  // Juliano's offer has a baked-in real snapshot even with no live key
  // configured, same fallback pattern as the rest of the app.
  if (offerId === "juliano-massarelli") {
    return closeCommandCenterSeed(offerId, offer.name, range);
  }

  return notConnectedSnapshot(offerId, offer.name, range);
}
