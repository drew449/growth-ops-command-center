import type { DashboardSnapshot } from "../types";

// Entirely fictional dataset for "Demo Client Co." — exists only to prove
// out the multi-tenant switcher without mixing fake numbers into the real
// Juliano Massarelli data in seed.ts. Round numbers are intentional so
// nobody mistakes this for a real account at a glance.
export const demoSnapshot: DashboardSnapshot = {
  sourceLabel: "Demo Client Co. (fictional demo data)",
  isLive: false,
  asOf: "2026-08-13T00:00:00Z",

  totals: {
    leadCount: 1200,
    opportunityCount: 900,
    wonCount: 90,
    lostCount: 210,
    activeCount: 600,
    wonRevenueCents: 45_000_00 * 10, // $450,000
    lostRevenueCents: 60_000_00 * 10, // $600,000
    activePipelineCents: 30_000_00 * 10, // $300,000
  },

  revenueByMonth: [
    { month: "2026-04-01", wonCents: 6_000_000, lostCents: 8_000_000, wonCount: 12, lostCount: 30 },
    { month: "2026-05-01", wonCents: 9_000_000, lostCents: 12_000_000, wonCount: 18, lostCount: 42 },
    { month: "2026-06-01", wonCents: 10_000_000, lostCents: 14_000_000, wonCount: 20, lostCount: 48 },
    { month: "2026-07-01", wonCents: 12_000_000, lostCents: 15_000_000, wonCount: 24, lostCount: 50 },
    { month: "2026-08-01", wonCents: 8_000_000, lostCents: 11_000_000, wonCount: 16, lostCount: 40 },
  ],

  leadFunnel: [
    { id: "new_lead", label: "New Lead", count: 200, order: 1 },
    { id: "contacted", label: "Contacted", count: 350, order: 2 },
    { id: "booked", label: "Booked", count: 150, order: 3 },
    { id: "closed", label: "Closed Won", count: 90, order: 4 },
    { id: "lost", label: "Lost", count: 210, order: 5 },
    { id: "unresponsive", label: "Unresponsive", count: 200, order: 6 },
  ],

  reps: [
    { userId: "demo_rep_1", name: "Alex Rivera", wonCount: 30, wonCents: 15_000_000, lostCount: 70, activeCount: 200 },
    { userId: "demo_rep_2", name: "Sam Okafor", wonCount: 35, wonCents: 18_000_000, lostCount: 80, activeCount: 220 },
    { userId: "demo_rep_3", name: "Priya Nair", wonCount: 25, wonCents: 12_000_000, lostCount: 60, activeCount: 180 },
  ],

  campaigns: [
    { campaign: "Meta | Cold Traffic", leadCount: 500 },
    { campaign: "Google Search | Brand", leadCount: 300 },
    { campaign: "Organic / Referral", leadCount: 400 },
  ],
};
