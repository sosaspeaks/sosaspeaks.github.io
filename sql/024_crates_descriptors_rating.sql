-- ============================================================================
-- SosaSpins Migration 024 — Add descriptors & rym_rating to crate_singles
-- Run once in Supabase Dashboard -> SQL Editor (idempotent)
-- ============================================================================
BEGIN;

ALTER TABLE public.crate_singles
  ADD COLUMN IF NOT EXISTS descriptors TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE public.crate_singles
  ADD COLUMN IF NOT EXISTS rym_rating NUMERIC(4,2)
  CHECK (rym_rating IS NULL OR (rym_rating >= 0 AND rym_rating <= 5));

COMMIT;
