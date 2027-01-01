-- 035_yearly_wrapups.sql
-- Annual Year-End Wrap-Up Awards (Top-3 Ranked across 3 Acts) + Article Embeds (idempotent)
-- Run in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.yearly_wrapups (
  year INT4 PRIMARY KEY CHECK (year >= 2000 AND year <= 2100),
  title TEXT,
  subtitle TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  article_slug TEXT,
  categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  stats_override JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure columns exist if table was partially created earlier
ALTER TABLE public.yearly_wrapups
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS subtitle TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS article_slug TEXT,
  ADD COLUMN IF NOT EXISTS categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS stats_override JSONB,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_yearly_wrapups_status
  ON public.yearly_wrapups (status, year DESC);

CREATE INDEX IF NOT EXISTS idx_yearly_wrapups_article_slug
  ON public.yearly_wrapups (article_slug)
  WHERE article_slug IS NOT NULL;

ALTER TABLE public.yearly_wrapups ENABLE ROW LEVEL SECURITY;

-- Public anon reads only published year-end wrap-ups (never invokes private.is_admin() for anon)
DROP POLICY IF EXISTS "Public read published yearly_wrapups" ON public.yearly_wrapups;
CREATE POLICY "Public read published yearly_wrapups"
  ON public.yearly_wrapups FOR SELECT
  TO anon
  USING (status = 'published');

-- Authenticated users read published wrap-ups; Admin reads both drafts and published
DROP POLICY IF EXISTS "Authenticated read yearly_wrapups" ON public.yearly_wrapups;
CREATE POLICY "Authenticated read yearly_wrapups"
  ON public.yearly_wrapups FOR SELECT
  TO authenticated
  USING (status = 'published' OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin insert yearly_wrapups" ON public.yearly_wrapups;
CREATE POLICY "Admin insert yearly_wrapups"
  ON public.yearly_wrapups FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin update yearly_wrapups" ON public.yearly_wrapups;
CREATE POLICY "Admin update yearly_wrapups"
  ON public.yearly_wrapups FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin delete yearly_wrapups" ON public.yearly_wrapups;
CREATE POLICY "Admin delete yearly_wrapups"
  ON public.yearly_wrapups FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.yearly_wrapups TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.yearly_wrapups TO authenticated;

COMMENT ON TABLE public.yearly_wrapups IS
  'Annual SosaSpins Year-End Wrap-Up superlatives (Top-3 ranked across Acts I-III) embedded in long-form articles.';
