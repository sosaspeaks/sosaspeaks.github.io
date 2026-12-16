-- 026_challenge_crate_quotas.sql
-- Per-month adjustable 7" Crates singles quota for Challenge Grid (idempotent)
-- Run in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.challenge_crate_quotas (
  month TEXT NOT NULL CHECK (length(trim(month)) > 0),
  year INT4 NOT NULL CHECK (year >= 2000 AND year <= 2100),
  quota INT4 NOT NULL DEFAULT 10 CHECK (quota >= 1 AND quota <= 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (month, year)
);

ALTER TABLE public.challenge_crate_quotas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read challenge_crate_quotas" ON public.challenge_crate_quotas;
CREATE POLICY "Public read challenge_crate_quotas"
  ON public.challenge_crate_quotas FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin insert challenge_crate_quotas" ON public.challenge_crate_quotas;
CREATE POLICY "Admin insert challenge_crate_quotas"
  ON public.challenge_crate_quotas FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin update challenge_crate_quotas" ON public.challenge_crate_quotas;
CREATE POLICY "Admin update challenge_crate_quotas"
  ON public.challenge_crate_quotas FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin delete challenge_crate_quotas" ON public.challenge_crate_quotas;
CREATE POLICY "Admin delete challenge_crate_quotas"
  ON public.challenge_crate_quotas FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.challenge_crate_quotas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.challenge_crate_quotas TO authenticated;
