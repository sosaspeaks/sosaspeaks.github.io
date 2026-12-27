-- ============================================================
-- 022: Migrate Recalibrate Relisten Reasons to 4 Concise Buckets
-- Hazy | Longevity | Fresh Ears | Deep Dive
-- Idempotent and safe to run in Supabase SQL Editor.
-- ============================================================

UPDATE public.challenge_backlog
SET relisten_reason = CASE lower(trim(relisten_reason))
  WHEN 'memory fog'        THEN 'Hazy'
  WHEN 'time capsule'      THEN 'Longevity'
  WHEN 'nostalgia check'   THEN 'Longevity'
  WHEN 'perspective shift' THEN 'Fresh Ears'
  WHEN 'second chance'     THEN 'Fresh Ears'
  WHEN 'ill-timed'         THEN 'Fresh Ears'
  WHEN 'slow burn'         THEN 'Fresh Ears'
  WHEN 'acquired taste'    THEN 'Fresh Ears'
  WHEN 'vibe mismatch'     THEN 'Fresh Ears'
  WHEN 'format upgrade'    THEN 'Fresh Ears'
  WHEN 'tunnel vision'     THEN 'Deep Dive'
  WHEN 'discography run'   THEN 'Deep Dive'
  WHEN 'single-track lock' THEN 'Deep Dive'
  ELSE relisten_reason
END
WHERE relisten_reason IS NOT NULL;

UPDATE public.spins
SET relisten_reason = CASE lower(trim(relisten_reason))
  WHEN 'memory fog'        THEN 'Hazy'
  WHEN 'time capsule'      THEN 'Longevity'
  WHEN 'nostalgia check'   THEN 'Longevity'
  WHEN 'perspective shift' THEN 'Fresh Ears'
  WHEN 'second chance'     THEN 'Fresh Ears'
  WHEN 'ill-timed'         THEN 'Fresh Ears'
  WHEN 'slow burn'         THEN 'Fresh Ears'
  WHEN 'acquired taste'    THEN 'Fresh Ears'
  WHEN 'vibe mismatch'     THEN 'Fresh Ears'
  WHEN 'format upgrade'    THEN 'Fresh Ears'
  WHEN 'tunnel vision'     THEN 'Deep Dive'
  WHEN 'discography run'   THEN 'Deep Dive'
  WHEN 'single-track lock' THEN 'Deep Dive'
  ELSE relisten_reason
END
WHERE relisten_reason IS NOT NULL;
