-- 28_profile_location_privacy.sql — stop exposing precise volunteer location.
--
-- profiles.location (GEOGRAPHY) was readable by anon (any row with a
-- portfolio slug) and by every authenticated user (USING (true) policy),
-- returning exact home coordinates to anyone via PostgREST. Column-level
-- revoke removes it from both roles; service_role (backend matching) is
-- unaffected. Owners still get their own location via get_my_location(),
-- an auth.uid()-scoped RPC granted only to authenticated.

REVOKE SELECT (location) ON public.profiles FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_my_location()
RETURNS TABLE (lat DOUBLE PRECISION, lng DOUBLE PRECISION)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    ST_Y(p.location::extensions.geometry),
    ST_X(p.location::extensions.geometry)
  FROM public.profiles p
  WHERE p.id = auth.uid() AND p.location IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.get_my_location() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_location() TO authenticated;
