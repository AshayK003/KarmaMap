-- 29_drop_payments.sql — remove the never-built payments schema.
--
-- Migration 09 created public.payments for paid featured-gig pins, but no
-- service, route, or UI was ever built on it (featureGig pins for free), and
-- migrations 17/24 kept patching a table nothing writes to. Dropping it
-- removes dead attack/maintenance surface; the 09 definition remains in
-- migration history if a future payments feature revives it.

DROP TABLE IF EXISTS public.payments;
