-- 033_challenge_wrapups.sql
-- Monthly Wrap-Up Superlatives for Challenge Portal + Wrap-Up Article embeds (idempotent)
-- Run in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.challenge_wrapups (
  month TEXT NOT NULL CHECK (length(trim(month)) > 0),
  year INT4 NOT NULL CHECK (year >= 2000 AND year <= 2100),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  article_slug TEXT,
  awards JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (month, year)
);

-- Ensure columns exist if table was partially created earlier
ALTER TABLE public.challenge_wrapups
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS article_slug TEXT,
  ADD COLUMN IF NOT EXISTS awards JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_challenge_wrapups_status
  ON public.challenge_wrapups (status, year DESC, month);

CREATE INDEX IF NOT EXISTS idx_challenge_wrapups_article_slug
  ON public.challenge_wrapups (article_slug)
  WHERE article_slug IS NOT NULL;

ALTER TABLE public.challenge_wrapups ENABLE ROW LEVEL SECURITY;

-- Public anon reads only published wrap-ups (never invokes private.is_admin() for anon)
DROP POLICY IF EXISTS "Public read published challenge_wrapups" ON public.challenge_wrapups;
CREATE POLICY "Public read published challenge_wrapups"
  ON public.challenge_wrapups FOR SELECT
  TO anon
  USING (status = 'published');

-- Authenticated users read published wrap-ups; Admin reads both drafts and published
DROP POLICY IF EXISTS "Authenticated read challenge_wrapups" ON public.challenge_wrapups;
CREATE POLICY "Authenticated read challenge_wrapups"
  ON public.challenge_wrapups FOR SELECT
  TO authenticated
  USING (status = 'published' OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin insert challenge_wrapups" ON public.challenge_wrapups;
CREATE POLICY "Admin insert challenge_wrapups"
  ON public.challenge_wrapups FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin update challenge_wrapups" ON public.challenge_wrapups;
CREATE POLICY "Admin update challenge_wrapups"
  ON public.challenge_wrapups FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin delete challenge_wrapups" ON public.challenge_wrapups;
CREATE POLICY "Admin delete challenge_wrapups"
  ON public.challenge_wrapups FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.challenge_wrapups TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.challenge_wrapups TO authenticated;
