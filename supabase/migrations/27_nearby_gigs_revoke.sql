-- 27_nearby_gigs_revoke.sql — finish the PUBLIC-execute lockdown from 17.
--
-- nearby_gigs is granted TO authenticated for map discovery, but migration
-- 17 never revoked the default PUBLIC execute privilege, so anon callers
-- could execute it too (verified live: anon RPC returned rows rather than
-- 42501). The frontend only calls it while signed in, so revoking PUBLIC
-- changes no legitimate flow.

REVOKE ALL ON FUNCTION public.nearby_gigs(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.nearby_gigs(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;
