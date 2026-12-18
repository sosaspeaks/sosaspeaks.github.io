-- 027_crates_scenes_movements.sql
-- Adds scenes and movements arrays to crate_singles so 7" Crate records
-- have parity with SosaSpins spin metadata and transfer cleanly on "Log a Spin".

ALTER TABLE public.crate_singles
  ADD COLUMN IF NOT EXISTS scenes text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS movements text[] NOT NULL DEFAULT '{}'::text[];
