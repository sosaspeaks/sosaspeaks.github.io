-- 030_article_companion_song.sql
-- Adds an optional nullable JSONB column `companion_song` to public.articles
-- for attaching a soundtrack / listening accompaniment to poems and essays:
-- { title, artist, album, year, cover_url, audio_url, spin_id }
-- Safe to run multiple times (idempotent).

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS companion_song JSONB;

COMMENT ON COLUMN public.articles.companion_song IS
  'Optional companion song metadata ({ title, artist, album, year, cover_url, audio_url, spin_id }) for poem/article accompaniment.';
