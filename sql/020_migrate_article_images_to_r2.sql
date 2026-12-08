-- Migration 020: Migrate remaining Supabase Storage URLs (article-images, covers, artists)
-- in articles.hero_image_url, articles.body_html, and song_of_the_day.cover_url to Cloudflare R2
-- (https://assets.sosaspeaks.org/).
--
-- IMPORTANT: Run this in Supabase SQL Editor ONLY AFTER:
--   1. `node scripts/download_supabase_storage.mjs`
--   2. `node scripts/upload_to_r2_wrangler.mjs`
--   3. Verifying sample https://assets.sosaspeaks.org/article-images/... URLs return HTTP 200.

BEGIN;

-- 1. articles.hero_image_url
UPDATE public.articles
SET hero_image_url = REPLACE(
  REPLACE(
    REPLACE(
      hero_image_url,
      'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/article-images/',
      'https://assets.sosaspeaks.org/article-images/'
    ),
    'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/covers/',
    'https://assets.sosaspeaks.org/covers/'
  ),
  'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/artists/',
  'https://assets.sosaspeaks.org/artists/'
)
WHERE hero_image_url LIKE 'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/%';

-- 2. articles.body_html (inline <img> tags, galleries, annotations)
UPDATE public.articles
SET body_html = REPLACE(
  REPLACE(
    REPLACE(
      body_html,
      'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/article-images/',
      'https://assets.sosaspeaks.org/article-images/'
    ),
    'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/covers/',
    'https://assets.sosaspeaks.org/covers/'
  ),
  'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/artists/',
  'https://assets.sosaspeaks.org/artists/'
)
WHERE body_html LIKE '%gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/%';

-- 3. song_of_the_day.cover_url
DO $$
BEGIN
  IF to_regclass('public.song_of_the_day') IS NOT NULL THEN
    UPDATE public.song_of_the_day
    SET cover_url = REPLACE(
      REPLACE(
        REPLACE(
          cover_url,
          'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/article-images/',
          'https://assets.sosaspeaks.org/article-images/'
        ),
        'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/covers/',
        'https://assets.sosaspeaks.org/covers/'
      ),
      'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/artists/',
      'https://assets.sosaspeaks.org/artists/'
    )
    WHERE cover_url LIKE 'https://gxgfuomkjrhixcjfvhvj.supabase.co/storage/v1/object/public/%';
  END IF;
END $$;

COMMIT;

-- Verification: all rows should report 0 remaining Supabase Storage URLs
SELECT 'articles_hero' AS tbl, COUNT(*) AS remaining
  FROM public.articles WHERE hero_image_url LIKE '%supabase.co/storage%'
UNION ALL
SELECT 'articles_body', COUNT(*)
  FROM public.articles WHERE body_html LIKE '%supabase.co/storage%'
UNION ALL
SELECT 'song_of_the_day', COUNT(*)
  FROM public.song_of_the_day WHERE cover_url LIKE '%supabase.co/storage%';
