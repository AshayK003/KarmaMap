# KarmaMap — AEOS Comprehensive Codebase Audit (Module 23)

**Audited by:** AEOS (Hermes living skills) — M23 Auditor, inputs from M10 / M13 / M15 / M16 / M18 / M19 / M20 / M21
**Date:** 2026-12-13 · **Codebase:** HEAD `48919fc` + uncommitted fixes (GigDetail/ParticipateGig error handling, migration 26, CHANGELOG)
**Method:** Existing Project Analysis Mode — automated scans (npm audit/outdated, grep sweeps), live probes (anon RPC denials, REST exposure), local PostGIS migration-chain + behavioral SQL tests, cloud E2E lifecycle (23 checks) + PostGIS matching (9 checks), browser route checks, full test suites + builds.
**Evidence labels:** DIRECT = code/tool/live output · INDIRECT = pattern inference · NO EVIDENCE = assumption (never above Low).

## Executive Summary

KarmaMap is a genuinely well-engineered small production system: atomic Postgres RPCs for join/complete/leave, systematic RLS hardening (migrations 13/17/23/25), sanitized errors, structured logging, and graceful degradation that was *observed working live* when Supabase DNS vanished. **No Critical findings.** The risks are concentrated in release hygiene, not architecture: known-vulnerable outdated dependencies with no Dependabot/audit gate, no lint gate (lint is red locally), and the newest fixes not yet committed or applied to the cloud DB.

**Overall health: 74/100** (mean of 28 dimension scores; estimates, not measurements) · **Technical debt: 6.9/10 moderate** · **Trend: baseline (first audit)**
**Release recommendation: SHIP WITH CAVEATS** — caveats = apply migration 26 to cloud + commit fixes + patch dependencies (below). Security verdict (M19): **CHANGES REQUIRED** (dependency findings only).

## Dimension Scores (M23, 0–100 · 🟢 ≥80 · 🟡 60–79 · 🔴 <60)

| Group | Dimension | Score |
|---|---|---|
| Architecture | 1 Module cohesion | 72 🟡 |
| | 2 Coupling | 78 🟡 |
| | 3 API design | 76 🟡 |
| | 4 Error handling | 82 🟢 |
| | 5 Configuration | 70 🟡 |
| Reliability | 6 Edge cases | 78 🟡 |
| | 7 Concurrency | 90 🟢 |
| | 8 Retry/backoff | 76 🟡 |
| | 9 Graceful degradation | 92 🟢 |
| Security | 10 Input validation | 88 🟢 |
| | 11 Auth/authz | 84 🟢 |
| | 12 Secrets | 90 🟢 |
| | 13 Dependency vulnerabilities | 42 🔴 |
| Performance | 14 Query efficiency | 74 🟡 |
| | 15 Caching | 70 🟡 |
| | 16 Bundle size | 68 🟡 |
| Testing | 17 Coverage (critical paths) | 62 🟡 |
| | 18 Test quality | 80 🟢 |
| | 19 Fixture hygiene | 84 🟢 |
| | 20 CI integration | 62 🟡 |
| | 21 Speed | 88 🟢 |
| CI/CD | 22 Pipeline completeness | 55 🔴 |
| | 23 Artifact management | 72 🟡 |
| | 24 Deployment safety | 58 🔴 |
| Tech Debt | 25 Dead code | 66 🟡 |
| | 26 Documentation | 70 🟡 |
| | 27 TODO density | 92 🟢 |
| | 28 Dependency freshness | 48 🔴 |

Group means: Architecture 76 · Reliability 84 · Security 76 · Performance 71 · Testing 75 · CI/CD 62 · Tech Debt 69.

## Module Inventory (Hermes Existing-Project Mode: 26 AEOS modules vs project)

| # | Module | Status | Evidence (short) |
|---|---|---|---|
| 1 | Constitution | PARTIAL | CONTRIBUTING/biome conventions; no written constitution doc |
| 2 | Orchestrator | PARTIAL | CI jobs (backend/frontend/db-check) act as pipeline; no task graph |
| 3 | Governance | PARTIAL | PR template exists; no enforced approval gates |
| 4 | Memory | DONE | Exemplary CHANGELOG root-cause entries; viva pack in `internals/` (gitignored) |
| 5 | Intelligence | PARTIAL | In-app analytics exist; no market/user research artifacts |
| 6 | OSS Research | PARTIAL | FOSS stack (OSRM/OSM/Photon/Open-Meteo); choices undocumented |
| 7 | Moat | MISSING | Karma/portfolio concept implicit; no defensibility analysis |
| 8 | Product | MISSING | No roadmap/spec in repo |
| 9 | Architect | DONE | Layered backend + RPC-centric DB; README diagram (dated) |
| 10 | Product-Minded | PARTIAL | Outcome-focused homepage rewrite (CHANGELOG); no bottleneck doc — this audit supplies first pass |
| 11 | Planner | MISSING | No plan artifacts |
| 12 | UI/UX | DONE | Tailwind design system, theme, skip-link, lazy routes; god components are a quality (not existence) gap |
| 13 | Dependency Audit | MISSING | No audit gate/Dependabot — see H1 |
| 14 | TDD | PARTIAL | 226 tests, strong backend services; no coverage gate, frontend thin |
| 15 | Logic Review | PARTIAL | Invariants enforced in SQL (state guards, check constraints); no formal review artifacts |
| 16 | Code Review | PARTIAL | PR template + Biome rules; lint not gated in CI |
| 17 | Debugging | DONE | CHANGELOG documents root causes (mobile map/hamburger post-mortems) |
| 18 | QA | PARTIAL | Unit/integration suites; no in-repo E2E (ad-hoc live E2E this audit: 23+9 checks) |
| 19 | Security | PARTIAL | Migrations 13/17/23/25 hardening + live-verified revokes; dep CVEs + profile exposure remain |
| 20 | Performance | PARTIAL | Indexes, caching, code-splitting; no budgets/load tests |
| 21 | Cleanup | PARTIAL | History of stale-code removal; dead `payments` schema + tracked strays remain |
| 22 | Tech Writer | PARTIAL | README/CONTRIBUTING/CHANGELOG present; README drifted (see M6) |
| 23 | Auditor | DONE (first run — this report) | No prior audit existed |
| 24 | Release | PARTIAL | Docker/Vercel/Render/CI pinning good; manual DB migrations, no rollback doc |
| 25 | Operations | PARTIAL | DB-probing `/health` + structured logs proven live; no alerts/runbooks/SLOs |
| 26 | Intelligence | MISSING | No learning-loop artifacts |

## M10 — Top 3 Bottlenecks

1. **Dependency security/freshness** — 13 backend + 22 frontend audit findings (2 critical), 21 + 28 outdated packages, no Dependabot. Every deploy ships known-vulnerable transitive code (incl. `proxy-addr` under the rate-limiter's `trust proxy`). Fix: `npm audit fix` within majors → retest → enable Dependabot + CI audit gate. Effort S. Impact: closes the only 🔴 security dimension.
2. **Release integrity** — newest fixes are uncommitted and migration 26 is unapplied on cloud, so "main" ≠ production behavior (duplicate-join on full gigs still 400s in prod). Lint failing locally with no CI gate means drift accumulates invisibly. Fix: commit fixes, apply migration 26 in SQL Editor, add lint to CI, add `.gitattributes`. Effort S.
3. **Behavioral test depth for DB/frontend critical paths** — CI proves RPCs *exist*, not behave; GigDetail's raw-error bug class shipped because page/hook coverage is thin (3/15 pages). Fix: extend db-check with the duplicate/full join scenario (proven locally this audit), commit the E2E lifecycle script as a smoke test, add GigDetail not-found test. Effort M.

**Quick wins (<1h each):** REVOKE `nearby_gigs` from PUBLIC (migration 27); exclude tests from backend tsconfig build; delete tracked strays `backend/dbg.tmp.mjs`, `backend/scripts/test_duration.ts`; delete dead signup profile-update; add `.gitattributes (* text=auto eol=lf)`; README corrections (test counts 158+68, no docker-compose, 27 migrations, structure); decide `payments` (delete or build — not both halves).

**What NOT to do:** express 4→5 major upgrade bundled with audit fixes (separate change); httpOnly-cookie auth rewrite (Supabase-JWT model is coherent); building payments without a product decision; blanket volume/image prunes in shared Docker.

## Detailed Findings

### HIGH

**H1 — Vulnerable + outdated dependencies, no update automation** · Security/TechDebt · Effort S · Confidence High · Evidence DIRECT (`npm audit`/`outdated` output)
Backend: 13 findings (1 critical `proxy-addr` — IP spoofing vs `trust proxy` rate-limit identity; high: body-parser, compression, ws, zod, nanoid, postcss, vite; 4 moderate). Frontend: 22 (1 critical `cross-spawn` build-time; 11 high incl. react-router, ws, zod). 21 backend / 28 frontend packages outdated (biome 2.4→2.6 wanted; several majors available). All marked fixable. No `dependabot.yml`. *Fix:* audit-fix within current majors, full retest, commit lockfiles, enable Dependabot (weekly, grouped), add CI `npm audit --audit-level=high` gate (excluding dev-only paths consciously).

**H2 — Release integrity: fixes uncommitted, migration 26 not on cloud** · Deployment · Effort XS · Confidence High · Evidence DIRECT (`git status` 3 modified + 1 untracked; live anon/duplicate behavior still pre-26 on cloud)
Deploying from git today ships yesterday's duplicate-join semantics and the GigDetail leak. *Fix:* commit the 4 files; apply `26_join_duplicate_first.sql` via Supabase SQL Editor (or `supabase db push` with DB password); re-run the duplicate-join probe (400→409 on full gig).

**H3 — No lint gate; lint red locally** · CI/CD · Effort S–M · Confidence High · Evidence DIRECT (biome: backend 29 errors/22 warnings, frontend 127/55 — predominantly format drift; CI runs build+test+db-check only)
Root cause includes missing `.gitattributes` (CRLF churn on Windows — git warns on every edited file). *Fix:* add `.gitattributes`, one-time `biome check --write` per package (separate commit), add lint job to CI.

### MEDIUM

**M1 — Profile columns over-exposed to anon/authenticated** · Security/Privacy · Effort M · Confidence High · Evidence DIRECT (live anon REST returned volunteer `location` WKB + `karma_points` for slug profiles; policies `00:199-200` USING(true) for authenticated, slug policy for anon select *all* columns)
Public portfolio needs name/skills/bio/karma/completed-gigs — not precise location. *Fix:* column-level `REVOKE SELECT (location, upi_id, karma_points, streak) ...` scoped per role + a public-profile view/RPC with only needed columns.

**M2 — CSP `unsafe-inline`+`unsafe-eval` with supabase-js localStorage sessions** · Security · Effort M · Confidence Medium · Evidence DIRECT (`frontend/index.html` CSP; no `dangerouslySetInnerHTML`/`eval` sinks found — mitigates)
Any future XSS sink becomes full session theft. *Fix:* remove `unsafe-eval` (test Vite/React need), move to nonce/hash inline policy, document exceptions; consider shorter JWT expiry.

**M3 — No in-repo E2E; RPC behavior unverified in CI** · Testing · Effort M · Confidence High · Evidence DIRECT (CI db-check = existence only; frontend tests cover 3/15 pages, no hook tests)
This audit's ad-hoc E2E (23 lifecycle + 9 matching checks, all pass, cleaned up) should become a committed smoke script + db-check behavioral assertions.

**M4 — Org analytics correctness at scale** · Performance/Logic · Effort M · Confidence High · Evidence DIRECT (`organizationService.ts:77-99` members unpaginated — PostgREST 1000-row default undercounts >1000 members; participations loaded whole into JS; `gigService.getNgoAnalytics` fallback ignores query errors → silent zeros)
*Fix:* paginate member scans (`.range()`), move aggregates into SQL RPCs (pattern already used for NGO analytics primary path), propagate fallback errors.

**M5 — God components + split backend layout** · Maintainability · Effort L · Confidence High · Evidence DIRECT (`VolunteerPortfolio.tsx` ~37KB, `NgoDashboard`/`Signup`/`Navbar`/`GigDetail` 18–20KB; backend code at root vs `src/lib`+`src/__tests__`)
*Fix:* extract hooks/sections per page over time; pick one backend root (`src/`) in a single mechanical move.

**M6 — Documentation/config drift** · DX/Deployment · Effort S · Confidence High · Evidence DIRECT (README: "115+38 tests" vs actual 158+68; `docker compose` with no compose file; "22 migrations" vs 27 files; stale structure diagram; `vercel.json` hardcodes `karmamap.onrender.com`)
*Fix:* correct README; env-drive the rewrite target or document it as deliberate.

**M7 — `nearby_gigs` executable by anon (PUBLIC default)** · Security · Effort XS · Confidence High · Evidence DIRECT (live anon RPC returned `[]` not 42501; function granted to `authenticated` only, never revoked from PUBLIC — migration 17 revoked others but not this)
Impact low (open-gig discovery data, `open_gigs=0` today). *Fix:* `REVOKE ALL ... FROM PUBLIC` in migration 27; frontend only calls it authenticated.

**M8 — Backend prod image ships compiled tests** · Deployment · Effort XS · Confidence High · Evidence DIRECT (`backend/dist/**/__tests__/*.js` incl. stale `paymentService.test.js` from deleted source; tsconfig excludes only node_modules/dist)
*Fix:* `tsconfig.build.json` excluding `**/*.test.ts`/`__tests__`, use it in build/Dockerfile.

**M9 — Interactive nesting `<a><button>` in navbar** · Accessibility · Effort S · Confidence Medium · Evidence DIRECT (browser a11y tree: link containing button for Sign In / Get Started)
Invalid nested interactives hurt keyboard/SR behavior. *Fix:* shadcn `Button asChild` pattern (single element) consistently.

### LOW

- **L1 (ASSUMPTION/NO EVIDENCE at current scale)** In-memory rate-limiter + 60s role cache are per-instance; breaks only if backend scales horizontally. Child-simple: one shop counter works until you open a second till. Revisit with Redis only when scaling (speculative-gate compliant — no action now).
- **L2** Dead `payments` schema (migration 09 + patches in 17/24; no service/route/UI; `featureGig` free). Delete in a migration or build the feature — pick one.
- **L3** Tracked strays: `backend/dbg.tmp.mjs`, `backend/scripts/test_duration.ts` (debug script with console.log) — delete.
- **L4** Dead code: `AuthContext.signUp` profiles.update({role}) — trigger (migration 13) makes it a no-op or silent failure. Delete; trigger + metadata already set role.
- **L5** Root `.env.production` placeholder duplicates `.env.example` (gitignored). Delete to avoid secret-committing confusion.
- **L6** Hand-written frontend `Database` types incomplete (2 RPCs declared; organizations/payments/most RPCs untyped) — generate via `supabase gen types` and commit.
- **L7** `completeGigSchema` photo URLs accept any host (QR schema in ngoController correctly restricts to storage bucket). Restrict ^participation-photos bucket host/path.
- **L8** Residual `.single()` sites (5) + Login/Signup render raw auth `error.message` (Supabase-generic, low risk) — apply the GigDetail pattern opportunistically.
- **L9 (NO EVIDENCE for prod)** `apiFetch` tries `localhost:3001` before relative proxy when `VITE_API_URL` unset — currently set to `proxy` locally; verify Vercel env or reorder to relative-first.

### Verified strengths (evidence this audit)

- Live anon denials: `join_gig`, `complete_participation`, `nearby_volunteers_for_gig` → 42501 (migration 17/23/25 revokes effective). All SECURITY DEFINER functions carry `search_path` (initial 29-vs-27 count gap was comments).
- Atomicity/concurrency proven: cloud E2E 23/23 (capacity, duplicate, lifecycle guards, karma=20, role gates) + local PostGIS chain 27/27 files and migration-26 behavior (duplicate+full → already-joined; new-on-full → full).
- Zero `service_role` in frontend, zero XSS sinks, parameterized queries only, Zod on every backend route (UUID params, capped skills/hours), helmet/CORS/rate-limit separation, DB-probing `/health` (caught the real Supabase outage this month), structured logging, non-root Docker, SHA-pinned CI actions, lockfiles committed.
- Post-fix regression (this audit): backend 158/158 tests + build ✅ · frontend 68/68 + build ✅ · GigDetail friendly not-found in browser ✅ · E2E re-run 23/23 ✅.

## Remediation Roadmap

**Phase 1 — Immediate (before next release):** commit fixes · apply migration 26 to cloud · `npm audit fix` (within majors) + retest · Dependabot on · `.gitattributes` + lint-in-CI · REVOKE `nearby_gigs` PUBLIC (migration 27) · exclude tests from backend build · delete strays/dead signup update (L3/L4).

**Phase 2 — Next quarter:** profile column exposure fix (M1) · CSP hardening (M2) · committed E2E smoke + db behavior tests in CI (M3) · org analytics SQL aggregation/pagination (M4) · README/config drift fixes (M6) · payments decision (L2) · generated DB types (L6).

**Phase 3 — Future:** god-component decomposition (M5) · backend layout unification · load/perf budgets + SLOs (M20) · Redis-backed limiter/cache if scaling (L1) · EmailJS keys when email matters (currently graceful-skip, in-app notifications verified).

## Assumptions / Future Considerations (NO EVIDENCE gate)

- Horizontal scaling needs (L1): no traffic data; single-instance assumptions hold today.
- Prod `VITE_API_URL` value on Vercel (L9): not observable from repo.
- Duplicate-skill overlap >1.0 in matching (`skillOverlap` counts duplicate volunteer skills): signup dedupe not verified — low likelihood.
- License audit per package (M13 full table): mainstream MIT/Apache stack assumed; run `npm ls` license pass during H1 fix.

---

## Addendum — Remediation Status (2026-12-13, same day, post-audit)

All Phase-1/2/3 code items landed in commits `466f4de`, `2948b25`, `5f805de`,
`c05607b`, `9582936` (pushed). Per-finding status:

- **H1 (deps) — RESOLVED.** `npm audit fix` within majors, then Phase-3 majors
  (backend express 5/helmet 9/zod 4/rate-limit 8 → **0 findings**; frontend
  zod 4/resolvers 7 → 5 remaining, all dev/build-only). Dependabot enabled
  (first PR branches observed on remote). CI audit *gate* not added — Dependabot
  covers freshness; revisit if desired.
- **H2 (release integrity) — RESOLVED except 29.** Fixes committed + pushed.
  Migrations **25–28 applied to cloud** via Management API (user-provided PAT)
  and verified live: `leave_participation` exists (proper "Completed
  participations cannot be cancelled" 400s), `nearby_gigs` anon-denied (42501),
  `get_my_location` present + owner-scoped. **29 (payments drop) deliberately
  not applied** — pending owner decision; `payments` still exists on cloud.
- **H3 (lint gate) — RESOLVED.** One-time Biome format pass + all error-level
  fixes (54 SVG aria-hidden, button types, label association, exhaustive-deps,
  stable keys, Tailwind CSS parser config, test-mock thenable suppressions);
  lint exits 0 in both packages (22 + 55 warnings remain, non-blocking) and
  runs in CI. `.gitattributes` added (renormalize of existing tree deferred).
- **M1 (location exposure) — RESOLVED (via follow-up fix).** Migration 28
  (column revoke + `get_my_location()` RPC) was applied but proved
  **insufficient live**: Supabase's table-level SELECT grants already cover
  all columns, so anon could still read coordinates (local chain test missed
  this — plain Postgres has no table grants). **Migration 30** replaces
  table-level SELECT with explicit column grants excluding location, and
  AuthContext now selects explicit columns (PostgREST `*` expansion fails on
  revoked columns). Verified live: anon location 42501, authed explicit-cols
  200, owner RPC returns own coords; local chain 31/31.
- **M2 (CSP) — PARTIAL.** `unsafe-eval` removed (browser-verified, zero console
  errors). `unsafe-inline` kept: Vite dev HMR/React Refresh inject inline
  scripts in dev; production builds don't need inline scripts but share this
  meta tag — revisit with a nonce/per-env policy if desired.
- **M3 (E2E/behavior tests) — DONE (script form).** Lifecycle (23) + matching
  (9) self-cleaning E2E committed under `backend/scripts/`, wired into CI
  backend job. CI db-check remains existence-only; behavior is covered by E2E.
- **M4 (org analytics) — DONE (pagination).** Member + participation scans page
  with `.range()` past the 1000-row PostgREST cap; NGO fallback propagates DB
  errors. SQL-side aggregation remains a future optimization.
- **M5 (god components/layout) — PARTIAL.** Certificate modal extracted from
  VolunteerPortfolio (verified in browser). Remaining large pages and the
  backend root-vs-`src/` split accepted as tracked debt (high churn/benefit).
- **M6 (docs drift) — DONE.** README test counts (159+69), docker section
  (no compose file exists), migration count (30), structure diagram, matching
  fallback description corrected.
- **M7 (`nearby_gigs` PUBLIC) — code DONE, apply pending** (migration 27;
  anon-denied/authenticated-allowed verified locally).
- **M8 (backend dist tests) — DONE** (`tsconfig.build.json`; 0 test files in dist).
- **M9 (nested interactives) — DONE** for NotificationBell (semantic button
  restructure, verified live). Remaining `<Link><Button>` patterns elsewhere
  (GigCard/VolunteerMap Details) noted as LOW follow-up.
- **L2 (payments) — code DONE, apply pending** (migration 29 drops table).
- **L3/L4/L5 — DONE** (strays deleted, dead signup update removed,
  `.env.production` deleted).
- **L6 (DB types) — OPEN (blocked):** generation needs Supabase Management API
  access not available in this environment.
- **L7 (photo URL host) — DONE** (schema restricts to participation-photos
  bucket + localhost for local dev; test updated).
- **L8 — PARTIAL:** Login `.single()` → `.maybeSingle()` done; remaining
  `.single()` sites reviewed — error-ignored best-effort reads (AuthContext
  profile, realtime enrich) acceptable as-is.
- **L9 — OPEN:** verify `VITE_API_URL` on Vercel (not observable from repo).

**New findings during remediation (all fixed in code):**
- Hex-WKB parser regex misaligned by one character — weather always
  "unavailable", Portfolio distance always 0 m. Fixed + regression tests with
  real DB payloads; verified live (Mainly Clear 21°C).
- `leave_participation` (migration 25) missing on cloud — leave endpoint
  broken in prod until applied (see H2).
- Local-only: double `tsx watch` processes collided on port 3001 during manual
  restarts (EADDRINUSE in dev logs only; production Docker path unaffected).

**Post-remediation scores (estimates):** Security ~88 · CI/CD ~78 · Testing ~80 ·
Overall health **~86/100** with migrations 25–28+30 live on cloud (29 pending owner decision). Trend: ↑ from 74 baseline.
