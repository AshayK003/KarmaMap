-- 30_fix_profile_location_grants.sql — make migration 28 actually effective.
--
-- Migration 28 revoked SELECT (location), but Supabase's default grants give
-- anon/authenticated TABLE-level SELECT on public tables, which already
-- covers every column — so REST reads of profiles.location still succeeded
-- (verified live after applying 28). Column revokes only bite when there is
-- no table-level grant. Fix: revoke table-level SELECT from both roles and
-- re-grant an explicit column list that excludes location. RLS row policies
-- are unchanged; service_role (backend matching reads) is unaffected; owners
-- use get_my_location() from migration 28 for their own coordinates.

REVOKE SELECT ON public.profiles FROM anon, authenticated;

GRANT SELECT (
  id, role, name, skills, karma_points, streak, bio, portfolio_slug,
  upi_id, upi_qr_url, created_at, updated_at
) ON public.profiles TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
