-- 029_article_title_subtitle.sql
-- Adds an optional separate italicized title subtitle line to public.articles
-- (distinct from `subtitle`, which remains the thesis blurb / card deck).
-- Safe to run multiple times (idempotent).

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS title_subtitle TEXT;

COMMENT ON COLUMN public.articles.title_subtitle IS
  'Optional second-line italicized title subtitle displayed directly beneath the main title (distinct from the thesis blurb in subtitle).';
