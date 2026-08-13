# Growth Ops Command Center

The agency's internal revenue tracker — one dashboard, multiple offers.
Each offer (Juliano Massarelli, Chris Barrera, etc.) gets its own data
connections (Close CRM today; Airtable, GoHighLevel, and Google Sheets are
wired into the model and ready to connect), its own credentials, and its
own view — switchable from one login rather than being separate builds.

## What changed in this pass

The dashboard was rebuilt around two ideas the previous version didn't
have: **offers as first-class, DB-backed tenants** (not a hardcoded array),
and **a home page simple enough for a non-operations person to read at a
glance**.

1. **Connections screen** (`/dashboard/connections`, admin-only) — add a
   new offer, then connect its Close and/or Airtable account by pasting
   credentials into a form. No env vars, no code changes, no redeploy.
   Credentials are stored per-offer in SQLite (`connections` table).
2. **Command Center home page** (`/dashboard`) — replaced the dense
   24-metric grid as the landing view. Now: 4 headline numbers (Cash
   collected, Contract value, Total leads, Avg deal size), a 6-step funnel
   row (leads → booked → rescheduled → showed → closed → cash/lead), and a
   Close CRM pipeline breakdown by stage. Today/week/month/all-time tabs.
   The old detailed 24-metric funnel board still exists, one click away, at
   `/dashboard/full-funnel`.

## Offers connected right now

| Offer | Status |
|---|---|
| **Juliano Massarelli** | Real Close CRM snapshot (4,397 leads, $357.0K cash collected, $600.1K contract value, 102 closed, 14.05% close rate) — connect a live `CLOSE_API_KEY` via the Connections screen to switch this from snapshot to live |
| **Chris Barrera** | Offer exists, no connection yet — dashboard shows a clean "not connected" state with a link to Connections. Add their Close API key (and Airtable, if used) when it arrives |
| **Demo Client Co.** | Intentionally fictional data, used to exercise the offer switcher without pretending a third real client exists |

## Getting started

```bash
npm install
cp .env.example .env.local   # optional — legacy env fallback for Juliano's Close key
npm run dev
```

The SQLite database (`data/app.db`) is created and seeded automatically on
first run: three offers (above) and four demo logins. Run `npm test` for
the adapter/aggregation test suite.

Open http://localhost:3000. Demo accounts (password for all:
`growthops2026`):

| Email | Role | Sees |
|---|---|---|
| `admin@agency.test` | Agency Admin | Every offer, Connections screen, rep leaderboard |
| `team@agency.test` | Agency Team | Every offer, Connections screen, rep leaderboard |
| `client@julianomassarelli.test` | Client | Locked to Juliano's offer, no rep names |
| `client@democo.test` | Client | Locked to the fictional demo offer |

## Connecting a real offer

1. Log in as `admin@agency.test` (or `team@agency.test`).
2. Open **Connections** in the sidebar.
3. Use **Add offer** if the offer isn't listed yet.
4. Under that offer, paste the Close API key (and/or Airtable token + base
   ID) into the form and save. The Command Center picks it up immediately
   — no restart needed.
5. Removing a connection is a one-click action on the same page.

**Current honesty caveat:** credentials are stored as plaintext JSON in
SQLite (`lib/data/connections.ts` flags this inline). That's fine for
getting Juliano and Chris Barrera working today; before other people's
client secrets pile up in here, this needs real encryption at rest (or a
secrets manager) — see "Next steps."

## Architecture

- **`src/lib/db/client.ts`** — SQLite connection, schema (`users`,
  `offers`, `connections`), and dev auto-seed. Wrapped in a synchronous
  retry-on-`SQLITE_BUSY` helper because `next build`'s parallel workers
  each import this module and race to initialize the same file on first
  run.
- **`src/lib/data/clients.ts`** — the offer registry, now DB-backed
  (`listClients`, `getClient`, `createOffer`) instead of a static array.
- **`src/lib/data/connections.ts`** — CRUD for per-offer credentials
  (`getConnection`, `upsertConnection`, `deleteConnection`,
  `listConnectionsForOffer`), typed per source (`CloseCredentials`,
  `AirtableCredentials`, `GoHighLevelCredentials`, `GoogleSheetsCredentials`).
- **`src/lib/data/command-center/`** — the new home-page data layer.
  `types.ts` defines `CommandCenterSnapshot`; `close.ts` has both the
  Juliano seed snapshot and a live aggregator (`getCloseCommandCenter`)
  that paginates Close leads + opportunities and filters by the selected
  time range; `get-command-center-snapshot.ts` assembles the final view per
  offer (demo → seed → live → not-connected, in that priority).
- **`src/app/dashboard/page.tsx`** — the Command Center home page.
- **`src/app/dashboard/full-funnel/page.tsx`** — the original 24-metric
  granular funnel board (Content → VSL/Applications → Calls/Booking →
  Closing), unchanged, now a secondary drill-down route. See its own
  section below.
- **`src/app/dashboard/connections/`** — the admin-only Connections UI
  (`page.tsx`) and its server actions (`actions.ts`:
  `addOfferAction`, `saveCloseConnectionAction`,
  `saveAirtableConnectionAction`, `removeConnectionAction`), all gated by
  `requireAdmin()`.
- **`src/lib/data/adapters/`** — `close.ts`, `airtable.ts`,
  `gohighlevel.ts` each accept an optional `credentials` argument (falling
  back to env vars for backward compatibility) so they work for any offer,
  not just one hardcoded account.
- **`src/lib/auth/`** — real auth: bcrypt password hashes, JWT session
  cookies (`jwt.ts`, `AUTH_SECRET` env var), `roles.ts` for the three-role
  permission model (`permissionsForRole`).

### The full funnel view (`/dashboard/full-funnel`)

Still the complete 24-metric funnel — Content → VSL & Applications → Calls
& Booking → Closing & Sales — each metric honestly labeled with where its
number comes from:

| Status | Meaning |
|---|---|
| **Live** | Fetched from a real API at request time |
| **Real snapshot** | Real data, from a baked-in snapshot rather than a live call |
| **Best effort** | Adapter written against the platform's real API, not yet tested against a live account |
| **Not connected** | No credentials configured yet |
| **Manual** | Inherently a human input (e.g. application quality score) |
| **Not yet tracked** | The agency doesn't track this today |

Dials, Connection Rate, Sales, Depos, AOV, and Revenue are real for
Juliano's offer. Wistia/Typeform/Meta/Instagram/TikTok are best-effort
(adapters exist, need credentials + a smoke test). The Lead List / Call
Outcome Airtable metrics stay "not connected" until an Airtable base with
that schema is linked via the Connections screen.

## Roles

| Role | Sees |
|---|---|
| Agency Admin | Every offer, Connections screen, rep leaderboard |
| Agency Team | Same as admin |
| Client | Their own offer's revenue/leads/conversion — no rep names, no Connections screen |

## Database

```bash
npm run db:seed                        # (re)seed the four demo accounts
npm run db:add-user -- --email=someone@client.com --name="Someone" \
  --role=client --clientId=juliano-massarelli --password=changeme123
```

`data/app.db` is gitignored — in Docker it's written to a mounted volume
(see "Deployment"). Moving to a hosted database (Postgres/Supabase/Turso)
later only requires changing `lib/db/client.ts`; nothing else talks to the
database directly.

## Testing

```bash
npm test
```

23 tests across 10 files — all data adapters (Close, Airtable, GoHighLevel,
Wistia, Typeform, Instagram, TikTok) plus the new Command Center
aggregation (cash collected, contract value, pipeline breakdown, booking/
show/close-rate math, and time-range filtering). Each mocks `fetch` with
realistic API responses; adapters without live credentials are verified
against realistic fixtures but haven't been run against a real account yet.

## Deployment

Builds to a self-contained Next.js "standalone" server (`next.config.ts` →
`output: "standalone"`).

**Docker** — `Dockerfile` + `.dockerignore` included (multi-stage,
`node:22-slim`, non-root user, expects `data/` mounted as a volume):

```bash
docker build -t growth-ops-dashboard .
docker run -p 3000:3000 \
  -e AUTH_SECRET=$(openssl rand -base64 32) \
  -v growth-ops-data:/app/data \
  growth-ops-dashboard
```

Not build-tested in this environment (no Docker available here) — the
standalone artifact it packages was verified directly.

**Vercel / Railway / Render / Netlify** — deploy from a git repo:
1. Push this repo to GitHub (or your git host).
2. Connect it in the provider's dashboard.
3. Set `AUTH_SECRET` (generate with `openssl rand -base64 32`) — required
   in production.
4. **SQLite caveat still applies**, more so now that `connections` lives in
   the same file as `users`: most serverless hosts don't offer persistent
   local disk, so `data/app.db` (offers, connections, users) won't survive
   between deploys there. Use a host with a persistent volume
   (Railway/Render) or move to a hosted database first.
5. Add offers and connect their Close/Airtable credentials via the
   Connections screen once it's live — no env vars needed per offer.

## Your next steps

1. **Get Chris Barrera's Close API key** (and Airtable, if they use it)
   and paste it into the Connections screen — that's the whole setup, no
   further build work needed on my end.
2. **Encrypt connection credentials at rest** before more client secrets
   accumulate in the `connections` table — currently plaintext JSON,
   flagged inline in `lib/data/connections.ts`.
3. **Pick a persistent-disk host** (Railway/Render) if you want this live
   outside your machine — SQLite needs a real disk to survive redeploys.
4. **Confirm the Sales vs. Depos mapping** (Close "Closed" = paid in full,
   "Instalment Paid" = deposit) matches how your sales team actually uses
   those two statuses — it's a reasonable guess, not confirmed.
5. Lower priority: add a Google Sheets adapter (the `SourceType` and
   credential shape already exist, just no adapter/UI wiring yet) for
   offers whose source of truth is a tracking sheet rather than a CRM.
