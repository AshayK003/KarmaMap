# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- `PATCH /api/participations/:participationId/leave`: volunteer leave path
  through the new `leave_participation` RPC (migration 25) — row lock,
  cancel-from-occupying-state guard, counter decrement in-transaction with
  the legacy trigger silenced (same single-writer protocol as join). Also
  closes a checked-in leak (the trigger only decremented joined→cancelled).
- Migration 24: NOT VALID check constraints (volunteers_needed ≥ 1, counter
  bounds, 30-day featured cap matching MAX_FEATURE_HOURS, payments
  amount > 0, hours range). `gig_date` intentionally unconstrained —
  completed gigs legitimately carry past dates; futurity is enforced at
  creation time by `createGigSchema`.
- Viva report pack (architecture, ER diagram, DFDs, SRS trace, test and
  latency evidence) under gitignored `internals/`.
- `PATCH /api/gigs/:gigId/status`: backend-owned gig lifecycle transitions
  (open to in_progress/cancelled, in_progress to completed/cancelled,
  cancelled to open) with 403 for non-owners and 409 for illegal moves.
  Migration 18 adds a database trigger rejecting illegal direct writes.
- 404 page with `*` catch-all route, skip-link and labelled main region.
- Homepage hides the stats strip on all-zero data (zeros signal emptiness);
  em-dash fallbacks remain for fetch failures.
- Rejoin after cancel (migration 19): a cancelled participation reactivates
  instead of locking the volunteer out; double joins still raise.
- Signup trigger guard (migration 20): retries are no-ops, unexpected roles
  default to volunteer.
- Gig read policy (migration 21): volunteers see open gigs; NGOs keep full
  read access to their own.
- CI `db-check` job: applies all 22 migration files to ephemeral
  Postgres+PostGIS and verifies the 7 RPCs exist.
- Test suites at backend 153 passing, frontend 63 passing.

### Changed

- Homepage copy rewritten around volunteer outcomes; NGO call-to-action
  demoted to a quiet link below the single primary CTA.
- Hero headline scales from `text-3xl` on small screens (was fixed `text-4xl`).
- Trust proxy enabled for correct rate limiting behind Render/Vercel.
- Separate write-only rate limiter (60/min in production); reads unchanged.
- Unknown `/api/*` routes return JSON 404; malformed JSON bodies return
  a clean 400 instead of parser internals.
- Raw database errors no longer leak to clients (`getMyOrg`, `getOrgName`).
- Matching scores proximity against the requested radius, not a fixed 50km.
- Email failure counting includes `false` results, not just rejections.
- `AuthContext` survives offline boot and clears local state on sign-out.
- `apiFetch` maps raw network failures to one friendly message.
- Null-safe formatting/geo/slug utilities; RFC5545-safe calendar filenames.
- Migrations 02, 12, 16 fixed for clean first-time apply (dropped the stale
  overload before redefining; `USING` on DELETE policies).
- Status transitions use conditional writes (id, owner, expected state);
  trigger rejections and races map to 409 instead of 500.
- Global error handler returns a generic message for database errors.
- Create-gig skill lists capped at 20 items of 50 chars.
- Org analytics pages large member lists and fails loudly on scan errors.
- Skill overlap unified on the 0-1 scale across frontend and backend.
- Gig weather uses the shared location parser (all formats, not just WKT).
- Photo uploads accept same-file retries and report signed-out picks.
- Map reloads on any gig update so closed gigs disappear without refresh.
- Storage policies are idempotent and create both buckets by SQL.
- Stale migration helper removed; `pg` moved to dev dependencies.
- Renamed Corporate Dashboard to Organization Dashboard (`/organization/*`;
  old `/corporate/*` paths redirect) — no corporate role exists, so the old
  name invited "who is this for?" questions.
- Phase-1 audit hygiene (see `reviews/AUDIT_REPORT.md`): dependencies patched
  via `npm audit fix` (backend 13→3 findings, frontend 22→6; criticals
  eliminated — remaining items need breaking majors (zod 4 / express 5) or
  are dev/build-only), Biome lint green and now gated in CI (incl. Tailwind
  CSS parser config), Dependabot enabled, backend production build excludes
  tests, migration 27 revokes PUBLIC execute on `nearby_gigs`, tracked debug
  strays removed, dead signup profile-update removed.
- Migration 28 revokes `SELECT (location)` on profiles from anon/authenticated
  (exact volunteer coordinates were readable via REST); owners use the new
  `get_my_location()` RPC (Portfolio distance calc migrated to it, graceful
  null before the migration is applied). Migration 29 drops the never-built
  `payments` table. Completion photo URLs are restricted to the
  participation-photos storage bucket at the schema layer. E2E lifecycle +
  matching scripts committed under `backend/scripts/` and run in CI
  (self-cleaning test users).
- Migration 30 makes the location revoke effective: migration 28's column
  revoke was insufficient against Supabase's table-level SELECT grants
  (verified live — anon could still read coordinates). Table-level SELECT on
  profiles replaced with explicit column grants excluding location;
  AuthContext now selects explicit columns (PostgREST `*` expansion fails on
  revoked columns). Migrations 25–28 + 30 applied to cloud via Management
  API and verified live; 29 (payments drop) deliberately not applied.
- Phase-3: dependency majors upgraded — backend express 5 / helmet 9 /
  zod 4 / express-rate-limit 8 (audit now 0 findings), frontend zod 4 +
  @hookform/resolvers 7 (audit high cleared; remaining frontend findings
  are dev/build-only). Certificate modal extracted from VolunteerPortfolio
  into `components/CertificateModal.tsx` (behavior verified in browser).
- Discovery-map travel modes and status glyphs now use Lucide icons
  (`Footprints`/`Bike`/`Car`, `Leaf` for CO₂ saved, `MapPin`, `Star`,
  `Check`, `X`) instead of emoji/unicode glyphs; org chart aligned to the
  emerald/teal brand gradient; signup placeholder neutralized.
- Home hero restructured (unslop): asymmetric split with a live Leaflet map
  preview (gig pins + dashed route line, non-interactive) beside
  left-aligned copy, replacing the centered stack; features de-templated
  from three equal cards to editorial rows. Sections/copy order preserved.
- Avatars are now local initials (DiceBear external API removed, CSP
  `img-src` host dropped with it); OG/Twitter meta tags and PWA 192/512 PNG
  icons added; CSP `script-src` is env-split via `VITE_CSP_SCRIPT`
  (`.env.development` keeps `'unsafe-inline'` for Vite HMR, production
  builds ship `script-src 'self'` only — verified in `dist/index.html`).
- GPS-denied map loads no longer overwrite the volunteer's saved profile
  location with the New Delhi default center: `useGeolocation` now reports a
  fix kind (`gps`/`cache`/`default`) and the picker derives `preset` for the
  fallback, so only real GPS/manual/search picks sync to the profile
  (regression tests added). Also: nested Link>Button interactives converted
  to single semantic links via `buttonVariants`, certificate modal gains
  Escape-to-close + focus trap/initial focus, `apiFetch` tries the
  same-origin proxy before the direct localhost URL, NGO analytics fallback
  chunks its `.in()` lists, and the CI E2E step skips gracefully when secrets
  are unavailable (fork PRs).
- NGO side unslop/UX pass (mirrors the volunteer-side pass): `NgoDashboard`
  decomposed — donation settings (`components/ngo/DonationSettingsCard`) and
  the gig search/filter/list (`components/ngo/GigManagementList`) extracted
  with state/handlers moving with them; page 511 → ~170 lines. Glass chart
  card, blur blob, rainbow stat-card top bars, page-background gradient, and
  every inline SVG on NGO surfaces replaced with solid surfaces and Lucide
  icons; headings/labels sentence-cased and jargon removed ("Geospatial
  Center", "transition status checkpoints", "score modifiers" → plain copy).
  Create Gig's four numeric fields now use a 2×2 grid (was 3+1), and the
  travel-mode picker only renders on maps that have gigs to route to.
  `window.confirm` on Close gig replaced with an inline two-step confirm;
  the public NGO donate control is a single semantic link (was a button
  nested in an anchor) and keeps the UPI deep link in-tab. Donation settings
  now sync the UPI input with the loaded profile, disable Save when
  unchanged, refresh the profile after save/upload, and restrict QR uploads
  to the PNG/JPEG/WebP types the service accepts. Navbar CTA unified to
  "Create a Gig" (was "Create Opportunity").
- NGO loading/empty/error states are honest now: the gig list shows a
  spinner instead of flashing "no gigs" before the first fetch settles
  (`useRealtimeGigs` exposes `loading`), org pages show a calm "Not a
  member" state instead of an unavailable/red-alarm error with a pointless
  retry, and the public NGO page distinguishes load failures (with retry)
  from a genuinely missing profile. Org CSV export escapes quotes and
  neutralises spreadsheet formula injection in volunteer/gig names.

### Fixed

- Volunteer map now restores the saved profile location on load (via the
  `get_my_location()` RPC, source shown as "last known location"): explicit
  picks were persisted but never read back, so a returning volunteer without
  a GPS fix landed on the New Delhi preset and saw no gigs. The restore
  never overrides an explicit pick made this session or a fresher GPS fix.
- Gig detail CTA is participation-aware: it now loads the viewer's own
  participation and shows "Complete this gig" + "Leave gig" (inline
  two-step confirm, backed by `PATCH /api/participations/:id/leave`) when
  joined, a disabled "Completed — nice work" when completed, and disabled
  "All spots filled" / closed / already-started states instead of offering
  Join. Previously every volunteer saw an enabled Join button and learned
  about duplicates from the error toast; there was no way to leave from the
  UI at all. Logged-out visitors hitting the RLS-hidden gig now get a
  "Sign in to view this gig" prompt instead of a bare not-found.
- Lifecycle E2E script sets the test volunteer's location through the
  `update_profile_location` RPC (the app path) instead of a raw GeoJSON
  PATCH, which PostgREST rejects with a 500.

- Volunteer discovery map invisible on mobile: the map wrapper's `flex-1`
  in the single-column layout collapsed the percentage-height map to 0px
  (desktop was unaffected). The wrapper now only grows on large screens,
  so the map renders at 50vh on phones. Verified at 390px (0px to 420px)
  with tap-to-pick working on touch; desktop unchanged at 1280px.
- Mobile menu no longer strands signed-in users: when the session exists
  but the profile is still loading or unreachable, the navbar (desktop bar
  and mobile drawer) shows a loading note with a working Sign Out instead
  of signed-out links.
- Volunteer map hint no longer claims the map is "on the right" (on mobile
  it sits above the picker).
- Mobile hamburger blank screen for signed-in users: the navbar renders one
  notification bell on desktop and a second one in the mobile drawer, and
  both shared a single realtime channel name. Opening the drawer threw
  inside an effect with no error boundary above the navbar, unmounting the
  whole app. Each realtime hook instance now uses a unique channel name, so
  the drawer opens with its full menu on all three auth states (verified at
  390px with zero page errors). The navbar is also wrapped in an error
  boundary with a slim brand fallback, so a future nav error can never blank
  the page again.
- Gig detail no longer leaks raw PostgREST errors: a missing gig now uses
  `maybeSingle()` so it lands in the friendly "Gig Not Found" state instead
  of rendering "Cannot coerce the result to a single JSON object"; real load
  failures log the raw error and show a generic message. Same treatment for
  the participation load on the participate page.
- Migration 26 (`26_join_duplicate_first.sql`): `join_gig` now checks for an
  existing live participation before the capacity check, so a duplicate join
  consistently raises "already joined" (backend 409) even when the gig is
  also full — previously the full-gig error (400) masked it. Genuinely new
  volunteers on a full gig still get the full error. Behaviour otherwise
  identical to migration 19 (cancelled-row reactivation preserved).
- Hex-WKB location parser regex was misaligned by one character, so every
  PostgREST geography value parsed to null: gig weather always showed
  "unavailable" and Portfolio "Distance Volunteered" was permanently 0 m.
  Fixed, with regression tests using real DB payloads. (Found live:
  `leave_participation` from migration 25 is also missing on cloud — apply
  migrations 25–29 together.)
- Org analytics now paginates member/participation scans with `.range()`
  windows instead of silently truncating at PostgREST's 1000-row cap, and
  the NGO analytics fallback surfaces DB errors instead of zeroed stats.

## [1.1.0] - 2026-08-23

Security and reliability release from a full-stack audit. Fixes race
conditions in the gig join/complete flows, closes privilege escalation paths
in the database layer, and repairs several silently broken features.

### Added

- Atomic `join_gig` database function: capacity is re-checked inside a locked
  transaction, so concurrent joins can no longer overfill a gig (the old JS
  check-then-act plus blind increment trigger could).
- Atomic `complete_participation` database function: status guard, participation
  update, and karma award happen in one transaction. A failed update can no
  longer pay karma for unrecorded work, and pending/cancelled participations
  cannot be completed.
- Row-level security hardening: `karma_points`, `streak`, and `role` on
  `profiles` can no longer be modified by client roles through the public API;
  RLS enabled on the previously exposed `organizations` table.
- `get_public_stats` RPC: landing-page counters now work for logged-out
  visitors and always show real numbers with a 60-second cache TTL.
- Volunteer-matching RPC returns volunteer emails again — match notification
  emails were silently never sending because the column was missing.
- Request ID middleware (`X-Request-Id`) for log correlation; `/health` now
  verifies database reachability and returns 503 when degraded.
- Retry with backoff on transient email failures (network errors and 5xx);
  permanent 4xx failures fail immediately.
- Route parameter validation: gig/participation IDs are validated as UUIDs at
  the router level; featured-gig hours capped at 720.
- In-memory role cache in auth middleware, removing one database query per
  authenticated request.

### Changed

- Completion flow notifies and emails after the transaction commits, as
  best-effort side effects that never block or roll back completion.
- Matching fallback computes real haversine distances from stored coordinates
  instead of returning fabricated distances for every volunteer.
- Frontend `apiFetch` fails fast on 4xx responses instead of retrying across
  both candidate URLs and all attempts (up to 12 requests before).
- Realtime participation counter re-fetches authoritative counts on any change
  instead of applying local +/- deltas that drifted from reality.
- Profile location only syncs on explicit picks (GPS/manual/search), not while
  browsing the map.
- Portfolio "Eco-Savings" estimate replaced with an honest "Distance
  Volunteered" stat computed from actual gig locations.
- Protected routes redirect to login if the profile has not loaded within an
  8-second grace period, instead of spinning forever.
- Public portfolio fetches only the columns it renders.
- Docker image runs as non-root with a HEALTHCHECK on Node 22; Vercel installs
  with `npm ci`; Render manifest includes EmailJS env vars and health check path.
- Frontend proxies `/api/*` to the backend in production via rewrite rules.

### Removed

- Hardcoded Lucknow preset button (replaced by neutral default-center preset).
- Fabricated CO2/tree conversion math.
- Unused `award_karma` service fallback (read-modify-write race) — karma moves
  entirely inside the atomic completion function.
