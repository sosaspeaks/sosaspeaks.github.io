-- ============================================================
-- 021: Trigram Indexes for Fast Historical Spins ILIKE Search (Issue #111)
-- Accelerates server-side `title.ilike.%q%` and `artist.ilike.%q%`
-- queries when autofilling Recalibrate entries on challenge.html.
-- Idempotent and safe to run in Supabase SQL Editor.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_spins_title_trgm
  ON public.spins USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_spins_artist_trgm
  ON public.spins USING gin (artist gin_trgm_ops);
