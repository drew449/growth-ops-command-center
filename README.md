# Growth Ops Dashboard

Internal sales/growth analytics dashboard for an infoproduct growth agency —
revenue, lead volume, conversion, and rep performance in one place, built to
be shared with clients too, with real per-user auth and per-client data
isolation.

## The full funnel (dashboard/page.tsx)

The dashboard home page is now the complete funnel your team specified —
Content → VSL & Applications → Calls & Booking → Closing & Sales, all 24
metrics, each one honestly labeled with where its number comes from:

| Status | Meaning |
|---|---|
| **Live** | Fetched from a real API at request time |
| **Real snapshot** | Real data, but from the 2026-08-13 baked-in snapshot rather than a live call |
| **Best effort** | Adapter is written against the platform's real API and will run the moment credentials are added — not yet tested against a live account |
| **Not connected** | No credentials configured yet |
| **Manual** | Inherently a human input (e.g. application quality score) |
| **Not yet tracked** | The agency doesn't track this today, per their own spec (Closing DQ Rate) |

Today: **Dials, Connection Rate, Sales, Depos, AOV, and Revenue are real**,
computed from the same Close CRM account as the rest of this app (Dials =
12,652 outbound calls, Connection Rate = 79.5%, 98 paid-in-full deals /
$348,614, 7 installment deals / $18,200, $366,814 total won revenue).
Everything else is either **best-effort** (Wistia, Typeform, Meta/Instagram,
TikTok — adapters exist, need credentials + a smoke test) or
**not connected** (the Lead List / Call Outcome data, which lives in an
Airtable base that isn't the one currently linked to this workspace — see
below).

A close look at the Sales/Depos split: Close's pipeline has three "won"
statuses — "Closed", "Instalment Paid", and "Upsold". This build maps
**Sales** = "Closed" (assumed paid in full) and **Depos** = "Instalment
Paid" (assumed partial/deposit). That's a reasonable guess, not a confirmed
definition — check it against how the sales team actually uses those two
statuses in Close before trusting the Sales/Depos split for reporting.

### The Airtable gap

Only one Airtable base is currently connected to this workspace
("Salespeak"), and its schema — `Closer EOD`, `Setter EOD`, `Closer
Onboarding/Upsell Call` (daily rep rollups) — doesn't match the `Lead List`
/ `Call Outcome` per-record tables the funnel spec calls for. Rather than
guess a mapping onto the wrong base, six metrics (Leads, Connect-to-Booking
%, Set/Booked, Booked-SOD, Total Calls Show, Setting Show Up Rate, Close
Rate) stay "not connected" until the right Airtable base is linked. The
adapter (`lib/data/funnel/airtable-funnel.ts`) is fully written — it just
needs `AIRTABLE_FUNNEL_BASE_ID` pointed at the correct base.

## What's real vs. seeded

- **Auth is real.** Email/password, bcrypt-hashed passwords, signed JWT
  sessions in an httpOnly cookie, backed by a real SQLite database
  (`data/app.db` via `lib/db/client.ts`) — not a flat file anymore. Four demo
  accounts auto-seed on first run; see "Database" below for adding real ones.
- **Multi-tenancy is real.** Every dashboard view is scoped to a client
  (`lib/data/clients.ts`). Client-role users are locked server-side to their
  own client; admin/team users get a client switcher in the header.
- **The Juliano Massarelli client's data is a real snapshot** pulled from
  the connected Close CRM account on 2026-08-13 (4,348 leads, 4,492
  opportunities, ~$367K won revenue, 14.4% win rate) — see
  `lib/data/adapters/seed.ts`. Add `CLOSE_API_KEY` and it switches to live.
- **"Demo Client Co." is intentionally fictional** — round numbers, fake
  rep names — so the multi-tenant switcher can be exercised without
  pretending a second real client exists yet.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: add CLOSE_API_KEY etc. for live data
npm run dev
```

The SQLite database at `data/app.db` is created and seeded with four demo
accounts automatically the first time the app runs (build or dev) — no
separate setup step needed. Run `npm test` to run the adapter test suite.

Open http://localhost:3000 and sign in. Demo accounts (password for all:
`growthops2026`):

| Email | Role | Sees |
|---|---|---|
| `admin@agency.test` | Agency Admin | Every client, incl. rep leaderboard |
| `team@agency.test` | Agency Team | Every client, incl. rep leaderboard |
| `client@julianomassarelli.test` | Client | Locked to the real connected account, no rep names |
| `client@democo.test` | Client | Locked to the fictional demo client |

## Architecture

- **`src/lib/data/types.ts`** — normalized shape (`DashboardSnapshot`) every
  adapter maps into. The UI only ever talks to this shape.
- **`src/lib/data/clients.ts`** — the client registry. Add a row here for
  every agency client you onboard, pointing at which source backs their
  dashboard (`close` / `gohighlevel` / `airtable` / `demo`).
- **`src/lib/data/adapters/`**
  - `seed.ts` — real, baked-in Close snapshot (fallback + default for the
    `juliano-massarelli` client).
  - `demo.ts` — fictional dataset for the `demo-client` tenant.
  - `close.ts` — **live** Close REST API adapter (Basic Auth via
    `CLOSE_API_KEY`). Paginates leads + opportunities, aggregates in memory.
  - `gohighlevel.ts` — **live** GoHighLevel adapter (Bearer token via
    `GHL_API_KEY` + `GHL_LOCATION_ID`). Same pagination/aggregation pattern.
    Pipeline-stage labels aren't resolved yet (shows a 3-bucket funnel) —
    see inline comment for how to extend.
  - `airtable.ts` — **live** Airtable adapter (`AIRTABLE_TOKEN` +
    `AIRTABLE_BASE_ID`). Airtable has no fixed schema, so field/status
    names are read from env vars (`AIRTABLE_STATUS_FIELD` etc.) rather than
    hard-coded — expect to tune these per client base.
  - None of the three live adapters have been run against a real API key in
    this pass (no credentials were available) — they're built against each
    platform's documented, stable REST API and mirror the exact aggregation
    logic used to build the Close seed data, but budget time to smoke-test
    each one against a real account before relying on it.
- **`src/lib/data/get-dashboard-data.ts`** — given a `clientId`, looks up
  that client's `source` and calls the matching adapter, falling back to
  seed/demo data if no credentials are configured or a live call fails.
- **`src/lib/data/selected-client.ts`** — resolves which client the current
  request should see (locked for client-role users, switchable + cookie-
  remembered for admin/team).
- **`src/lib/data/funnel-types.ts` + `src/lib/data/funnel/`** — the separate
  full-funnel model (see "The full funnel" above). `funnel/base-metrics.ts`
  is the spec-defined list of all 24 metrics; `funnel/close.ts`,
  `funnel/wistia.ts`, `funnel/typeform.ts`, `funnel/instagram.ts`,
  `funnel/tiktok.ts`, and `funnel/airtable-funnel.ts` each layer real values
  on top where credentials exist. `get-funnel-snapshot.ts` assembles the
  final view.
- **`src/lib/db/client.ts`** — the SQLite connection + schema + dev
  auto-seed (see "Database" above).
- **`src/lib/auth/`**
  - `users.ts` — query layer over the SQLite `users` table.
  - `jwt.ts` — signs/verifies the session token (`AUTH_SECRET` env var).
  - `session.ts` — reads the session cookie server-side; every page/layout
    calls `getSession()` rather than touching cookies directly.
  - `roles.ts` — the three roles and what each can see
    (`permissionsForRole`).

## Roles

| Role | Sees |
|---|---|
| Agency Admin | Everything for every client, incl. rep-level leaderboard, plus the client switcher |
| Agency Team | Same as admin |
| Client | Revenue, leads, conversion, campaigns for their own client only — no rep names/attribution |

## Database

User accounts live in a real SQLite database (`data/app.db`), via
`lib/db/client.ts` — schema is created and, if the table is empty, seeded
with the four demo accounts automatically on first run. That auto-seed is a
dev convenience and should be treated as such once real clients get logins.

To manage users explicitly:

```bash
npm run db:seed                        # (re)seed the four demo accounts
npm run db:add-user -- --email=someone@client.com --name="Someone" \
  --role=client --clientId=juliano-massarelli --password=changeme123
```

`data/app.db` is gitignored (it's local state, not source) — in Docker it's
written to a mounted volume instead (see "Deployment"). The query surface
consumers actually touch (`findUserByEmail`, `findUserById`, `listUsers` in
`lib/auth/users.ts`) is the only thing that would need to change to move to
Postgres/Supabase later; nothing else in `lib/auth` or the app talks to the
database directly.

## Testing

```bash
npm test
```

21 tests across all 9 data adapters (`src/**/*.test.ts`), each mocking
`fetch` with realistic API responses and asserting the aggregation math —
revenue bucketing, won/lost/active splits, rep leaderboards, funnel
percentages, pagination loops, and the cents-vs-dollars conversions each
platform uses differently. This is what "best-effort" means concretely for
the untested adapters (Wistia/Typeform/Meta/TikTok/Airtable funnel): the
parsing and math are verified against realistic fixtures, but none have
been run against a real account yet.

## Deployment

The app builds to a self-contained Next.js "standalone" server
(`next.config.ts` sets `output: "standalone"`) — verified in this pass by
running the built output directly (`node .next/standalone/server.js`) and
confirming it serves and redirects correctly.

**Docker** — a `Dockerfile` + `.dockerignore` are included (multi-stage,
`node:22-slim`, runs as a non-root user, expects `data/` mounted as a
volume for the SQLite file to persist across restarts):

```bash
docker build -t growth-ops-dashboard .
docker run -p 3000:3000 \
  -e AUTH_SECRET=$(openssl rand -base64 32) \
  -e CLOSE_API_KEY=... \
  -v growth-ops-data:/app/data \
  growth-ops-dashboard
```

Note: this Dockerfile hasn't been built/run in this pass — there's no
Docker available in this environment to test it in. What *was* verified is
the exact artifact it packages (the standalone build). Build it once
yourself before relying on it.

**Vercel / Railway / Render / Netlify** — all support deploying a Next.js
app directly from a git repo:
1. This repo is already git-initialized locally (`git init` + an initial
   commit). Push it to GitHub (or your git host of choice) —
   `git remote add origin <url> && git push -u origin main`.
2. Connect the repo in your hosting provider's dashboard. A Vercel
   connector is available to link from this workspace for managing
   deployments, but linking a *new* project still has to happen on
   Vercel's side (the connector's tools are read-only — listing/inspecting
   projects, not creating or triggering deploys).
3. Set the environment variables from `.env.example` in the hosting
   provider's dashboard. `AUTH_SECRET` is required in production — generate
   one with `openssl rand -base64 32`.
4. **SQLite caveat:** most serverless hosts (Vercel included) don't offer
   persistent local disk, so `data/app.db` won't survive between deploys
   there. Either use a host with a persistent volume (Railway/Render both
   support this), or swap `lib/db/client.ts` for a hosted database
   (Postgres/Supabase/Turso) before deploying to a serverless platform.
5. Once it's live, rotate the demo account passwords / add real client
   logins (`npm run db:add-user`) before sharing the URL outside the
   agency.

## Your next steps

Everything above was done without needing anything from you. What's left
needs your input or accounts:

1. **Point at the right Airtable base** for Lead List / Call Outcome data
   (or connect that Airtable account here) — unlocks 6 metrics.
2. **Add API credentials** for whichever of Wistia / Typeform / Meta
   (Instagram) / TikTok you want live — each adapter is written and tested
   against mock data, just needs real keys plus one real-account smoke test.
3. **Confirm the Sales vs. Depos mapping** (Close "Closed" = paid in full,
   "Instalment Paid" = deposit) actually matches how your sales team uses
   those two statuses.
4. **Pick a host and push this to git** if you want it live on the
   internet rather than local — see "Deployment" above. If you'd rather
   deploy from a persistent-disk host (Railway/Render) or move to a hosted
   database first, say the word and that's the next thing I'd build.

Smaller, lower-urgency items: resolve GHL pipeline stage labels instead of
the current 3-bucket open/won/lost funnel; campaign attribution is thin for
the real Close client (only ~2% of leads carry a campaign tag); and the
five funnel-adapter env vars (Wistia/Typeform/Meta/TikTok/Airtable) aren't
namespaced per client yet, which is fine with one real client and won't be
with two.
