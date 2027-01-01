-- Migration 036: Clean Article Excerpts (Skip TOC, Interview Q&A, Footnotes & Decode Entities)
-- Note: In PostgreSQL regexes without the 'n' flag, '.' already matches newlines (whereas [\s\S] does NOT).
-- Fixes SosaSpins / Sosa Study review preview cards that previously surfaced TOC or footnote citations.
-- Run once in the Supabase SQL Editor (idempotent).

BEGIN;

CREATE OR REPLACE FUNCTION public.extract_article_excerpt(raw_html TEXT, max_len INT DEFAULT 360)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $extract_excerpt$
DECLARE
  cleaned TEXT;
  rec RECORD;
  para_plain TEXT;
  out_text TEXT := '';
  para_count INT := 0;
BEGIN
  IF raw_html IS NULL OR length(btrim(raw_html)) = 0 THEN
    RETURN NULL;
  END IF;

  cleaned := raw_html;

  -- Strip scripts, styles, footnote superscripts, nav/details, figures, blockquotes,
  -- headings, and non-prose paragraphs (TOC, interview Q&A, citations, captions).
  -- Note: In PostgreSQL 'gi' mode (without 'n'), '.' already matches newlines.
  cleaned := regexp_replace(cleaned, '<script[^>]*>.*?</script>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<style[^>]*>.*?</style>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<sup[^>]*>.*?</sup>', '', 'gi');
  cleaned := regexp_replace(cleaned, '<nav[^>]*>.*?</nav>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<details[^>]*>.*?</details>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<figure[^>]*>.*?</figure>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<figcaption[^>]*>.*?</figcaption>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<blockquote[^>]*>.*?</blockquote>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<p[^>]*class=["''][^"'']*(?:toc|qa-question-text|qa-answer-text|source|image-caption|footnote|citation|quote-text)[^"'']*["''][^>]*>.*?</p>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<(?:ol|ul)[^>]*class=["''][^"'']*(?:toc|footnote|citation|references)[^"'']*["''][^>]*>.*?</(?:ol|ul)>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '<h[1-6][^>]*>.*?</h[1-6]>', ' ', 'gi');
  cleaned := regexp_replace(cleaned, '\[\[[^\]]+\]\]', ' ', 'g');

  -- Pass 1: Prefer actual <p class="post-text"> prose paragraphs
  FOR rec IN
    SELECT t.m[1] AS raw_p
    FROM regexp_matches(
      cleaned,
      '<p[^>]*class=["''][^"'']*post-text[^"'']*["''][^>]*>(.*?)</p>',
      'gi'
    ) AS t(m)
  LOOP
    para_plain := btrim(regexp_replace(regexp_replace(rec.raw_p, '<[^>]+>', ' ', 'g'), '\s+', ' ', 'g'));
    IF length(para_plain) >= 28 THEN
      out_text := CASE WHEN out_text = '' THEN para_plain ELSE out_text || ' ' || para_plain END;
      para_count := para_count + 1;
      EXIT WHEN para_count >= 3 OR length(out_text) >= max_len;
    END IF;
  END LOOP;

  -- Pass 2: Fallback to any remaining plain <p> paragraph if article has no .post-text
  IF out_text = '' THEN
    FOR rec IN
      SELECT t.m[1] AS raw_p
      FROM regexp_matches(cleaned, '<p(?:\s[^>]*)?>(.*?)</p>', 'gi') AS t(m)
    LOOP
      para_plain := btrim(regexp_replace(regexp_replace(rec.raw_p, '<[^>]+>', ' ', 'g'), '\s+', ' ', 'g'));
      IF length(para_plain) >= 28 THEN
        out_text := CASE WHEN out_text = '' THEN para_plain ELSE out_text || ' ' || para_plain END;
        para_count := para_count + 1;
        EXIT WHEN para_count >= 3 OR length(out_text) >= max_len;
      END IF;
    END LOOP;
  END IF;

  -- Pass 3: Final fallback if raw HTML had no <p> tags at all
  IF out_text = '' THEN
    out_text := btrim(regexp_replace(regexp_replace(cleaned, '<[^>]+>', ' ', 'g'), '\s+', ' ', 'g'));
  END IF;

  -- Decode common HTML entities cleanly
  out_text := replace(out_text, '&nbsp;', ' ');
  out_text := replace(out_text, '&quot;', '"');
  out_text := replace(out_text, '&ldquo;', '“');
  out_text := replace(out_text, '&rdquo;', '”');
  out_text := replace(out_text, '&lsquo;', '‘');
  out_text := replace(out_text, '&rsquo;', '’');
  out_text := replace(out_text, '&#39;', '''');
  out_text := replace(out_text, '&apos;', '''');
  out_text := replace(out_text, '&mdash;', '—');
  out_text := replace(out_text, '&ndash;', '–');
  out_text := replace(out_text, '&hellip;', '…');
  out_text := replace(out_text, '&lt;', '<');
  out_text := replace(out_text, '&gt;', '>');
  out_text := replace(out_text, '&amp;', '&');
  out_text := btrim(regexp_replace(out_text, '\s+', ' ', 'g'));

  IF length(out_text) = 0 THEN
    RETURN NULL;
  END IF;
  IF length(out_text) <= max_len THEN
    RETURN out_text;
  END IF;
  RETURN rtrim(regexp_replace(left(out_text, max_len - 1), '\s+\S*$', '')) || '…';
END;
$extract_excerpt$;

-- Re-backfill all articles so existing TOC/footnote-polluted excerpts are immediately cleaned
UPDATE public.articles
SET excerpt = public.extract_article_excerpt(body_html, 360)
WHERE body_html IS NOT NULL;

COMMIT;
