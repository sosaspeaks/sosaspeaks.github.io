-- Migration 036: Clean Article Excerpts (Skip TOC, Interview Q&A, Shortcodes & Decode Entities)
-- Fixes SosaSpins / Sosa Study review preview cards that previously surfaced
-- "Table of Contents ..." and un-decoded HTML entities (&quot;, &#39;, etc.) from
-- public.extract_article_excerpt().
-- Run once in the Supabase SQL Editor (idempotent).

BEGIN;

CREATE OR REPLACE FUNCTION public.extract_article_excerpt(raw_html TEXT, max_len INT DEFAULT 360)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  cleaned TEXT;
  prose_match TEXT[];
BEGIN
  IF raw_html IS NULL OR length(btrim(raw_html)) = 0 THEN
    RETURN NULL;
  END IF;

  cleaned := raw_html;

  -- Remove scripts, styles, TOC containers, nav/details, figures/captions, and interview Q&A blocks
  cleaned := regexp_replace(cleaned, '<script[^>]*>[\s\S]*?</script>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<style[^>]*>[\s\S]*?</style>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<nav[^>]*>[\s\S]*?</nav>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<details[^>]*>[\s\S]*?</details>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<figure[^>]*>[\s\S]*?</figure>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<figcaption[^>]*>[\s\S]*?</figcaption>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<div[^>]*class=["''][^"'']*(?:toc-box|table-of-contents|interview-qa|article-metadata-row|quote-block)[^"'']*["''][^>]*>[\s\S]*?</div>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<(?:ol|ul)[^>]*class=["''][^"'']*toc[^"'']*["''][^>]*>[\s\S]*?</(?:ol|ul)>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<h[1-6][^>]*>[\s\S]*?</h[1-6]>', ' ', 'gi');

  -- Strip studio/wrap-up shortcodes like [[yearend-summary:2026]] or [[spin:...]]
  cleaned := regexp_replace(cleaned, '\[\[[^\]]+\]\]', ' ', 'g');

  -- Prefer actual <p class="post-text"> prose paragraphs when present
  SELECT array_agg(m[1])
  INTO prose_match
  FROM regexp_matches(cleaned, '<p[^>]*class=["''][^"'']*post-text[^"'']*["''][^>]*>([\s\S]*?)</p>', 'gi') AS m;

  IF prose_match IS NOT NULL AND array_length(prose_match, 1) > 0 THEN
    cleaned := array_to_string(prose_match[1:3], ' ');
  ELSE
    SELECT array_agg(m[1])
    INTO prose_match
    FROM regexp_matches(cleaned, '<p\b[^>]*>([\s\S]*?)</p>', 'gi') AS m;

    IF prose_match IS NOT NULL AND array_length(prose_match, 1) > 0 THEN
      cleaned := array_to_string(prose_match[1:3], ' ');
    END IF;
  END IF;

  -- Strip remaining HTML tags
  cleaned := regexp_replace(cleaned, '<[^>]+>', ' ', 'g');

  -- Decode common HTML entities cleanly
  cleaned := replace(cleaned, '&nbsp;', ' ');
  cleaned := replace(cleaned, '&quot;', '"');
  cleaned := replace(cleaned, '&ldquo;', '“');
  cleaned := replace(cleaned, '&rdquo;', '”');
  cleaned := replace(cleaned, '&lsquo;', '‘');
  cleaned := replace(cleaned, '&rsquo;', '’');
  cleaned := replace(cleaned, '&#39;', '''');
  cleaned := replace(cleaned, '&apos;', '''');
  cleaned := replace(cleaned, '&mdash;', '—');
  cleaned := replace(cleaned, '&ndash;', '–');
  cleaned := replace(cleaned, '&hellip;', '…');
  cleaned := replace(cleaned, '&lt;', '<');
  cleaned := replace(cleaned, '&gt;', '>');
  cleaned := replace(cleaned, '&amp;', '&');

  -- Collapse whitespace
  cleaned := regexp_replace(cleaned, '\s+', ' ', 'g');
  cleaned := btrim(cleaned);

  IF length(cleaned) = 0 THEN
    RETURN NULL;
  END IF;
  IF length(cleaned) <= max_len THEN
    RETURN cleaned;
  END IF;
  RETURN rtrim(regexp_replace(left(cleaned, max_len - 1), '\s+\S*$', '')) || '…';
END;
$$;

-- Re-backfill all articles so existing TOC-polluted excerpts are immediately cleaned
UPDATE public.articles
SET excerpt = public.extract_article_excerpt(body_html, 360)
WHERE body_html IS NOT NULL;

COMMIT;
