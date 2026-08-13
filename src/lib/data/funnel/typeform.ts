import "server-only";
import type { MetricOverlay } from "./types-shared";

// Best-effort adapter for Typeform's Responses + Insights APIs
// (https://www.typeform.com/developers/responses/, /insights/).
// Auth: Bearer personal access token.
// Requires TYPEFORM_TOKEN and TYPEFORM_FORM_ID (the application form).
//
// NOT TESTED against a real Typeform account in this pass. Two things to
// verify once connected:
// 1. `total_items` on the responses endpoint is the "Applications Submitted
//    (Incl. DQs)" count — this should be reliable, it's a documented field.
// 2. The Insights summary endpoint's exact shape for "form starts" varies
//    by Typeform plan (Insights requires a paid plan) — the field path
//    below (`summary.responses.completed` vs. total displays) may need
//    adjusting; without Insights access, Application Completion Rate can't
//    be computed at all (Typeform's Responses API alone doesn't expose
//    partial/abandoned form starts).
export async function getTypeformFunnelMetrics(): Promise<MetricOverlay> {
  const token = process.env.TYPEFORM_TOKEN;
  const formId = process.env.TYPEFORM_FORM_ID;
  if (!token || !formId) throw new Error("TYPEFORM_TOKEN / TYPEFORM_FORM_ID are not set");

  const authHeader = { Authorization: `Bearer ${token}` };

  const responsesRes = await fetch(
    `https://api.typeform.com/forms/${formId}/responses?page_size=1`,
    { headers: authHeader, cache: "no-store" }
  );
  if (!responsesRes.ok) throw new Error(`Typeform API error ${responsesRes.status}: ${await responsesRes.text()}`);
  const responsesJson = (await responsesRes.json()) as { total_items: number };
  const applicationsSubmitted = responsesJson.total_items;

  const overlay: MetricOverlay = {
    applications_submitted: { status: "best_effort", value: applicationsSubmitted },
  };

  try {
    const insightsRes = await fetch(`https://api.typeform.com/insights/${formId}/summary`, {
      headers: authHeader,
      cache: "no-store",
    });
    if (insightsRes.ok) {
      const insightsJson = (await insightsRes.json()) as {
        summary?: { responses?: { completed?: number; total_responses?: number } };
      };
      const completed = insightsJson.summary?.responses?.completed;
      const totalStarted = insightsJson.summary?.responses?.total_responses;
      if (typeof completed === "number" && typeof totalStarted === "number" && totalStarted > 0) {
        overlay.application_completion_rate = {
          status: "best_effort",
          value: (completed / totalStarted) * 100,
        };
      }
    }
    // Insights requires a paid Typeform plan — silently skip completion
    // rate if it's unavailable rather than failing the whole adapter.
  } catch {
    // same: don't let a missing Insights endpoint break submission count
  }

  return overlay;
}
