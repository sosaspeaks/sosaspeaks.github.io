-- Migration 019: Performance & Egress Optimizations
-- 1. Enable pg_trgm and add a GIN trigram index on public.spins(review_url)
--    so ILIKE '%slug=...%' lookups from sosa-study.js avoid sequential scans.
-- 2. Add a lightweight plain-text `excerpt` column on public.articles (auto-maintained
--    by trigger on INSERT/UPDATE of body_html) so SosaSpins review preview cards never
--    download full `body_html` columns across all published essays.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_spins_review_url_trgm
  ON public.spins
  USING gin (review_url gin_trgm_ops);

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS excerpt TEXT;

CREATE OR REPLACE FUNCTION public.extract_article_excerpt(raw_html TEXT, max_len INT DEFAULT 320)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  cleaned TEXT;
BEGIN
  IF raw_html IS NULL OR length(btrim(raw_html)) = 0 THEN
    RETURN NULL;
  END IF;
  -- Strip HTML tags and collapse whitespace into a clean single-line excerpt
  cleaned := regexp_replace(raw_html, '<script[^>]*>[\s\S]*?</script>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<style[^>]*>[\s\S]*?</style>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<[^>]+>', ' ', 'g');
  cleaned := regexp_replace(cleaned, '\s+', ' ', 'g');
  cleaned := btrim(cleaned);
  IF length(cleaned) <= max_len THEN
    RETURN cleaned;
  END IF;
  RETURN rtrim(left(cleaned, max_len - 1)) || '…';
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_article_excerpt_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.excerpt IS NULL OR btrim(NEW.excerpt) = '' OR (TG_OP = 'UPDATE' AND NEW.body_html IS DISTINCT FROM OLD.body_html) THEN
    NEW.excerpt := public.extract_article_excerpt(NEW.body_html, 320);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_articles_sync_excerpt ON public.articles;
CREATE TRIGGER trg_articles_sync_excerpt
  BEFORE INSERT OR UPDATE OF body_html, excerpt ON public.articles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_article_excerpt_trigger();

-- Backfill existing articles once
UPDATE public.articles
SET excerpt = public.extract_article_excerpt(body_html, 320)
WHERE excerpt IS NULL AND body_html IS NOT NULL;

COMMIT;
