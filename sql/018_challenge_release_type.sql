-- ============================================================================
-- 018_challenge_release_type.sql
-- Adds release type (Album, EP, Single, Mixtape, Music Video, Extra) to
-- public.challenge_backlog and backfills existing rows from matching spins.
-- Idempotent & safe to re-run in the Supabase SQL Editor.
-- ============================================================================

ALTER TABLE public.challenge_backlog
  ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'Album';

-- Backfill existing backlog rows from the most recent matching spin's type
WITH matched_spin_types AS (
  SELECT DISTINCT ON (lower(btrim(artist)), lower(btrim(title)))
    lower(btrim(artist)) AS norm_artist,
    lower(btrim(title))  AS norm_title,
    btrim(type)          AS spin_type
  FROM public.spins
  WHERE type IS NOT NULL AND btrim(type) <> ''
  ORDER BY lower(btrim(artist)), lower(btrim(title)), log_date DESC NULLS LAST, id DESC
)
UPDATE public.challenge_backlog cb
SET type = CASE
  WHEN lower(ms.spin_type) = 'ep' THEN 'EP'
  ELSE ms.spin_type
END
FROM matched_spin_types ms
WHERE lower(btrim(cb.artist)) = ms.norm_artist
  AND lower(btrim(cb.title)) = ms.norm_title
  AND (cb.type IS NULL OR btrim(cb.type) = '' OR cb.type = 'Album');
