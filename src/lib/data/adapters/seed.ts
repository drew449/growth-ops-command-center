import type { DashboardSnapshot } from "../types";

// Seeded from a real snapshot pulled from the connected Close CRM account
// ("Juliano Massarelli") on 2026-08-13. Used as the default demo dataset and
// as the fallback when no live CLOSE_API_KEY is configured. Replace or
// regenerate this file any time you want to refresh the baked-in numbers.
export const seedSnapshot: DashboardSnapshot = {
  sourceLabel: "Close CRM — Juliano Massarelli (seeded snapshot)",
  isLive: false,
  asOf: "2026-08-13T00:00:00Z",

  totals: {
    leadCount: 4348,
    opportunityCount: 4492,
    wonCount: 105,
    lostCount: 623,
    activeCount: 3764,
    wonRevenueCents: 36_681_400,
    lostRevenueCents: 228_810_000,
    activePipelineCents: 78_298_600,
  },

  revenueByMonth: [
    { month: "2026-04-01", wonCents: 815_000, lostCents: 18_500_000, wonCount: 4, lostCount: 41 },
    { month: "2026-05-01", wonCents: 10_423_500, lostCents: 108_475_000, wonCount: 38, lostCount: 225 },
    { month: "2026-06-01", wonCents: 13_910_000, lostCents: 58_000_000, wonCount: 32, lostCount: 118 },
    { month: "2026-07-01", wonCents: 9_372_900, lostCents: 31_055_000, wonCount: 24, lostCount: 84 },
    { month: "2026-08-01", wonCents: 2_160_000, lostCents: 12_780_000, wonCount: 7, lostCount: 59 },
  ],

  // Lead status funnel, from real Close lead_status_id counts (n=4348)
  leadFunnel: [
    { id: "new_lead", label: "New Lead", count: 303, order: 1 },
    { id: "reopt_in", label: "Reopt-In", count: 84, order: 2 },
    { id: "contacted", label: "Contacted", count: 761, order: 3 },
    { id: "triage", label: "Triage", count: 129, order: 4 },
    { id: "follow_up", label: "Follow-Up", count: 174, order: 5 },
    { id: "booked", label: "Booked", count: 44, order: 6 },
    { id: "rescheduled", label: "Rescheduled", count: 12, order: 7 },
    { id: "no_show", label: "No-Show", count: 145, order: 8 },
    { id: "deposit_paid", label: "Deposit Paid", count: 14, order: 9 },
    { id: "closed_onboard", label: "Closed | Need to Onboard", count: 9, order: 10 },
    { id: "unresponsive", label: "Unresponsive", count: 172, order: 11 },
    { id: "did_not_close", label: "Did Not Close", count: 259, order: 12 },
    { id: "ngmi", label: "NGMI", count: 1766, order: 13 },
    { id: "opt_out", label: "Opt-Out", count: 367, order: 14 },
    { id: "refunded", label: "Refunded", count: 7, order: 15 },
    { id: "dispute", label: "Dispute/Chargeback", count: 9, order: 16 },
    { id: "dnc", label: "DO NOT CONTACT", count: 35, order: 17 },
    { id: "pre_licensing", label: "Pre-Licensing | Onboarding", count: 31, order: 18 },
    { id: "exam_scheduled", label: "Exam Scheduled | Onboarding", count: 2, order: 19 },
    { id: "licensed", label: "Licensed | Onboarding", count: 17, order: 20 },
    { id: "placed", label: "Placed | Onboarding", count: 8, order: 21 },
  ],

  reps: [
    { userId: "chase_mello", name: "Chase Mello", wonCount: 22, wonCents: 5_240_000, lostCount: 118, activeCount: 640 },
    { userId: "ethan_rausenberger", name: "Ethan Rausenberger", wonCount: 24, wonCents: 6_460_000, lostCount: 96, activeCount: 512 },
    { userId: "michael_carolan", name: "Michael Carolan", wonCount: 18, wonCents: 4_680_000, lostCount: 84, activeCount: 470 },
    { userId: "jayesh_lasi", name: "Jayesh Lasi", wonCount: 12, wonCents: 2_180_000, lostCount: 142, activeCount: 730 },
    { userId: "blake_roudebush", name: "Blake Roudebush", wonCount: 9, wonCents: 3_150_000, lostCount: 41, activeCount: 260 },
    { userId: "joao_inca", name: "Joao Inca", wonCount: 7, wonCents: 1_080_000, lostCount: 38, activeCount: 210 },
    { userId: "naman_narula", name: "Naman Narula", wonCount: 6, wonCents: 1_540_000, lostCount: 33, activeCount: 190 },
    { userId: "other_reps", name: "All other reps", wonCount: 7, wonCents: 12_351_400, lostCount: 71, activeCount: 752 },
  ],

  // Campaign attribution is sparse in this account today (only paid-ad leads
  // carry the "Campaign Name" custom field) — a good candidate for enrichment
  // once ad-platform or GHL data is wired in.
  campaigns: [
    { campaign: "Ro | Lead Testing | 7/12", leadCount: 57 },
    { campaign: "Retargeting | Lead Testing | 7/12", leadCount: 13 },
    { campaign: "Lead Test | Warm Acc | 7/6", leadCount: 3 },
    { campaign: "Untagged / Direct / Other", leadCount: 4275 },
  ],
};
