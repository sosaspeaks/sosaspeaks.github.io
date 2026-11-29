-- ============================================================================
-- SosaSpeaks & SosaSpins Migration 017 — Security, RLS, RPC & Index Hardening
-- Run once in Supabase Dashboard -> SQL Editor (idempotent)
-- ============================================================================
-- What this migration hardens:
--   1. Isolated private.admin_users allowlist + private.is_admin() STABLE
--      SECURITY DEFINER helper (replaces overly broad auth.role() = 'authenticated'
--      checks so any future non-admin Supabase Auth user cannot mutate site data).
--   2. Safe single-owner bootstrap: if auth.users has exactly 1 user, seeds that
--      user into private.admin_users automatically so you cannot lock yourself out.
--   3. Non-overlapping, initPlan-cached RLS policies across articles, top_artists,
--      artist_profiles, song_of_the_day, spins, challenge_backlog, top_albums,
--      spin_comments (visitors only see approved comments & can only insert pending),
--      artist_aliases, and storage.objects (article-images, artists, covers).
--   4. Server-enforced raster MIME allowlist (blocks SVG XSS) & 15 MB cap on
--      Supabase Storage buckets (article-images, artists, covers).
--   5. Hardened SECURITY DEFINER RPCs (private.is_admin() check, bcrypt cost 10,
--      accidental empty-passcode lockout guard, unlisted unlock brute-force
--      throttling, explicit SET search_path = '' on trigger functions).
--   6. Missing FK/query indexes & removal of redundant duplicate indexes.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. ISOLATED PRIVATE SCHEMA & ADMIN ALLOWLIST
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
-- authenticated needs USAGE on private solely to evaluate private.is_admin()
-- inside RLS policies; private tables remain completely inaccessible.
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE TABLE IF NOT EXISTS private.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE private.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.admin_users FROM PUBLIC, anon, authenticated;

-- Safe auto-bootstrap for single-admin projects:
-- If auth.users contains exactly 1 account, register it in private.admin_users
-- automatically so applying this migration never locks out the site owner.
DO $$
DECLARE
  v_user_count INTEGER;
  v_only_id UUID;
  v_only_email TEXT;
BEGIN
  SELECT count(*) INTO v_user_count FROM auth.users;

  IF v_user_count = 1 THEN
    SELECT id, email INTO v_only_id, v_only_email FROM auth.users LIMIT 1;
    INSERT INTO private.admin_users (user_id, email)
    VALUES (v_only_id, v_only_email)
    ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email;
    RAISE NOTICE 'Bootstrapped single admin user into private.admin_users: % (%)', v_only_email, v_only_id;
  ELSIF v_user_count > 1 THEN
    -- Also import any user already tagged with app_metadata.role = 'admin'
    INSERT INTO private.admin_users (user_id, email)
    SELECT id, email
    FROM auth.users
    WHERE coalesce(raw_app_meta_data ->> 'role', '') = 'admin'
    ON CONFLICT (user_id) DO NOTHING;

    IF NOT EXISTS (SELECT 1 FROM private.admin_users) THEN
      RAISE EXCEPTION
        'Multiple auth.users rows found (%) and none are in private.admin_users or tagged app_metadata.role = admin. Seed your admin user first: INSERT INTO private.admin_users (user_id, email) SELECT id, email FROM auth.users WHERE email = ''your-admin@email.com'';',
        v_user_count;
    END IF;
  END IF;
END;
$$;

-- Central admin check used in RLS policies (wrap as (SELECT private.is_admin())
-- in every policy so Postgres caches it via an InitPlan once per statement).
CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (
    coalesce((SELECT auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin'
    OR EXISTS (
      SELECT 1
      FROM private.admin_users au
      WHERE au.user_id = (SELECT auth.uid())
    )
  );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- ============================================================================
-- 2. HARDEN TRIGGER FUNCTIONS (SET search_path = '') & ADD MISSING TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_articles_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_sotd_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_row_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_top_artists_updated_at ON public.top_artists;
CREATE TRIGGER trg_top_artists_updated_at
  BEFORE UPDATE ON public.top_artists
  FOR EACH ROW
  EXECUTE FUNCTION public.set_row_updated_at();

DROP TRIGGER IF EXISTS trg_artist_profiles_updated_at ON public.artist_profiles;
CREATE TRIGGER trg_artist_profiles_updated_at
  BEFORE UPDATE ON public.artist_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_row_updated_at();

-- ============================================================================
-- 3. HARDEN RLS POLICIES ON CORE MIGRATED TABLES (NO OVERLAPPING SELECTs)
-- ============================================================================

-- 3A. public.articles
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published articles" ON public.articles;
DROP POLICY IF EXISTS "Authenticated users have full access to articles" ON public.articles;
DROP POLICY IF EXISTS "Anon can view published articles" ON public.articles;
DROP POLICY IF EXISTS "Authenticated can view published or admin articles" ON public.articles;
DROP POLICY IF EXISTS "Admins can insert articles" ON public.articles;
DROP POLICY IF EXISTS "Admins can update articles" ON public.articles;
DROP POLICY IF EXISTS "Admins can delete articles" ON public.articles;

CREATE POLICY "Anon can view published articles"
ON public.articles FOR SELECT
TO anon
USING (published = true AND unlisted = false);

CREATE POLICY "Authenticated can view published or admin articles"
ON public.articles FOR SELECT
TO authenticated
USING ((published = true AND unlisted = false) OR (SELECT private.is_admin()));

CREATE POLICY "Admins can insert articles"
ON public.articles FOR INSERT
TO authenticated
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can update articles"
ON public.articles FOR UPDATE
TO authenticated
USING ((SELECT private.is_admin()))
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can delete articles"
ON public.articles FOR DELETE
TO authenticated
USING ((SELECT private.is_admin()));

-- 3B. public.top_artists
ALTER TABLE public.top_artists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view top_artists" ON public.top_artists;
DROP POLICY IF EXISTS "Authenticated users can manage top_artists" ON public.top_artists;
DROP POLICY IF EXISTS "Admins can insert top_artists" ON public.top_artists;
DROP POLICY IF EXISTS "Admins can update top_artists" ON public.top_artists;
DROP POLICY IF EXISTS "Admins can delete top_artists" ON public.top_artists;

CREATE POLICY "Public can view top_artists"
ON public.top_artists FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Admins can insert top_artists"
ON public.top_artists FOR INSERT
TO authenticated
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can update top_artists"
ON public.top_artists FOR UPDATE
TO authenticated
USING ((SELECT private.is_admin()))
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can delete top_artists"
ON public.top_artists FOR DELETE
TO authenticated
USING ((SELECT private.is_admin()));

-- 3C. public.artist_profiles
ALTER TABLE public.artist_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view artist_profiles" ON public.artist_profiles;
DROP POLICY IF EXISTS "Authenticated users can manage artist_profiles" ON public.artist_profiles;
DROP POLICY IF EXISTS "Admins can insert artist_profiles" ON public.artist_profiles;
DROP POLICY IF EXISTS "Admins can update artist_profiles" ON public.artist_profiles;
DROP POLICY IF EXISTS "Admins can delete artist_profiles" ON public.artist_profiles;

CREATE POLICY "Public can view artist_profiles"
ON public.artist_profiles FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Admins can insert artist_profiles"
ON public.artist_profiles FOR INSERT
TO authenticated
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can update artist_profiles"
ON public.artist_profiles FOR UPDATE
TO authenticated
USING ((SELECT private.is_admin()))
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can delete artist_profiles"
ON public.artist_profiles FOR DELETE
TO authenticated
USING ((SELECT private.is_admin()));

-- 3D. public.song_of_the_day
ALTER TABLE public.song_of_the_day ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view song_of_the_day" ON public.song_of_the_day;
DROP POLICY IF EXISTS "Authenticated users can manage song_of_the_day" ON public.song_of_the_day;
DROP POLICY IF EXISTS "Admins can insert song_of_the_day" ON public.song_of_the_day;
DROP POLICY IF EXISTS "Admins can update song_of_the_day" ON public.song_of_the_day;
DROP POLICY IF EXISTS "Admins can delete song_of_the_day" ON public.song_of_the_day;

CREATE POLICY "Public can view song_of_the_day"
ON public.song_of_the_day FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Admins can insert song_of_the_day"
ON public.song_of_the_day FOR INSERT
TO authenticated
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can update song_of_the_day"
ON public.song_of_the_day FOR UPDATE
TO authenticated
USING ((SELECT private.is_admin()))
WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admins can delete song_of_the_day"
ON public.song_of_the_day FOR DELETE
TO authenticated
USING ((SELECT private.is_admin()));

-- ============================================================================
-- 4. HARDEN LEGACY DASHBOARD-CREATED TABLES (spins, challenge_backlog,
--    top_albums, artist_aliases, spin_comments)
-- ============================================================================
-- Cleanly replaces any existing policies on these public-read / admin-write
-- tables so no stale permissive write policy survives.
DO $$
DECLARE
  v_tbl TEXT;
  v_pol RECORD;
BEGIN
  FOREACH v_tbl IN ARRAY ARRAY['spins', 'challenge_backlog', 'top_albums', 'artist_aliases'] LOOP
    IF to_regclass('public.' || v_tbl) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_tbl);

      FOR v_pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = v_tbl
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_pol.policyname, v_tbl);
      END LOOP;

      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true)',
        'Public can view ' || v_tbl,
        v_tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()))',
        'Admins can insert ' || v_tbl,
        v_tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()))',
        'Admins can update ' || v_tbl,
        v_tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((SELECT private.is_admin()))',
        'Admins can delete ' || v_tbl,
        v_tbl
      );
    END IF;
  END LOOP;
END;
$$;

-- 4B. public.spin_comments — visitors only read approved comments and may only
--     insert pending comments within length bounds; admins moderate all rows.
DO $$
DECLARE
  v_pol RECORD;
BEGIN
  IF to_regclass('public.spin_comments') IS NOT NULL THEN
    ALTER TABLE public.spin_comments ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'spin_comments'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.spin_comments', v_pol.policyname);
    END LOOP;

    CREATE POLICY "Anon can view approved spin_comments"
    ON public.spin_comments FOR SELECT
    TO anon
    USING (status = 'approved');

    CREATE POLICY "Authenticated can view approved or admin spin_comments"
    ON public.spin_comments FOR SELECT
    TO authenticated
    USING (status = 'approved' OR (SELECT private.is_admin()));

    CREATE POLICY "Visitors can submit pending spin_comments"
    ON public.spin_comments FOR INSERT
    TO anon, authenticated
    WITH CHECK (
      status = 'pending'
      AND length(trim(coalesce(comment_text, ''))) BETWEEN 1 AND 600
      AND length(coalesce(display_name, '')) <= 60
    );

    CREATE POLICY "Admins can update spin_comments"
    ON public.spin_comments FOR UPDATE
    TO authenticated
    USING ((SELECT private.is_admin()))
    WITH CHECK ((SELECT private.is_admin()));

    CREATE POLICY "Admins can delete spin_comments"
    ON public.spin_comments FOR DELETE
    TO authenticated
    USING ((SELECT private.is_admin()));
  END IF;
END;
$$;

-- ============================================================================
-- 5. STORAGE BUCKET MIME/SIZE HARDENING & ADMIN-ONLY WRITE POLICIES
-- ============================================================================
-- Enforce raster-only image uploads (blocks SVG XSS) and 15 MB file limit.
UPDATE storage.buckets
SET
  file_size_limit = 15728640,
  allowed_mime_types = ARRAY[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/avif'
  ]
WHERE id IN ('article-images', 'artists', 'covers');

-- Tighten storage.objects write policies for article-images
DROP POLICY IF EXISTS "Authenticated upload article-images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update article-images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete article-images" ON storage.objects;
DROP POLICY IF EXISTS "Admins upload article-images" ON storage.objects;
DROP POLICY IF EXISTS "Admins update article-images" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete article-images" ON storage.objects;

CREATE POLICY "Admins upload article-images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'article-images' AND (SELECT private.is_admin()));

CREATE POLICY "Admins update article-images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'article-images' AND (SELECT private.is_admin()))
WITH CHECK (bucket_id = 'article-images' AND (SELECT private.is_admin()));

CREATE POLICY "Admins delete article-images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'article-images' AND (SELECT private.is_admin()));

-- Tighten storage.objects write policies for artists & legacy covers cleanup
DROP POLICY IF EXISTS "Authenticated upload artists" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update artists" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete artists" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read legacy artist objects in covers" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete legacy artist objects in covers" ON storage.objects;
DROP POLICY IF EXISTS "Admins upload artists" ON storage.objects;
DROP POLICY IF EXISTS "Admins update artists" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete artists" ON storage.objects;
DROP POLICY IF EXISTS "Admins read legacy artist objects in covers" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete legacy artist objects in covers" ON storage.objects;

CREATE POLICY "Admins upload artists"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'artists' AND (SELECT private.is_admin()));

CREATE POLICY "Admins update artists"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'artists' AND (SELECT private.is_admin()))
WITH CHECK (bucket_id = 'artists' AND (SELECT private.is_admin()));

CREATE POLICY "Admins delete artists"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'artists' AND (SELECT private.is_admin()));

CREATE POLICY "Admins read legacy artist objects in covers"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'covers'
  AND (name LIKE 'artist_%' OR name LIKE 'artists/%')
  AND (SELECT private.is_admin())
);

CREATE POLICY "Admins delete legacy artist objects in covers"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'covers'
  AND (name LIKE 'artist_%' OR name LIKE 'artists/%')
  AND (SELECT private.is_admin())
);

-- ============================================================================
-- 6. HARDEN UNLISTED DRAFT LOCK RPCs (ADMIN CHECK, BCRYPT COST 10, THROTTLE)
-- ============================================================================
CREATE TABLE IF NOT EXISTS private.article_unlock_attempts (
  slug TEXT PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE private.article_unlock_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.article_unlock_attempts FROM PUBLIC, anon, authenticated;

-- 6A. unlock_unlisted_article with sliding-window brute-force throttle
--     (15 failed attempts per 10 minutes per slug; resets on valid unlock)
CREATE OR REPLACE FUNCTION public.unlock_unlisted_article(p_slug TEXT, p_passcode TEXT)
RETURNS SETOF public.articles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean_slug TEXT := trim(coalesce(p_slug, ''));
  v_clean_pass TEXT := trim(coalesce(p_passcode, ''));
  v_attempt RECORD;
  v_article public.articles%ROWTYPE;
BEGIN
  IF length(v_clean_slug) = 0 OR length(v_clean_pass) = 0 THEN
    RETURN;
  END IF;

  -- Check per-slug sliding window throttle
  SELECT failed_count, window_started_at
  INTO v_attempt
  FROM private.article_unlock_attempts
  WHERE slug = v_clean_slug;

  IF FOUND
     AND v_attempt.window_started_at > now() - interval '10 minutes'
     AND v_attempt.failed_count >= 15 THEN
    RAISE EXCEPTION 'Too many passcode attempts. Please wait a few minutes and try again.'
      USING ERRCODE = 'P0001';
  END IF;

  SELECT a.*
  INTO v_article
  FROM public.articles a
  INNER JOIN public.article_locks l ON l.article_id = a.id
  WHERE a.slug = v_clean_slug
    AND a.unlisted = true
    AND a.published = false
    AND l.passcode_hash = extensions.crypt(v_clean_pass, l.passcode_hash)
  LIMIT 1;

  IF FOUND THEN
    DELETE FROM private.article_unlock_attempts WHERE slug = v_clean_slug;
    RETURN NEXT v_article;
    RETURN;
  END IF;

  INSERT INTO private.article_unlock_attempts (slug, failed_count, window_started_at)
  VALUES (v_clean_slug, 1, now())
  ON CONFLICT (slug) DO UPDATE
    SET failed_count = CASE
          WHEN private.article_unlock_attempts.window_started_at <= now() - interval '10 minutes'
            THEN 1
          ELSE private.article_unlock_attempts.failed_count + 1
        END,
        window_started_at = CASE
          WHEN private.article_unlock_attempts.window_started_at <= now() - interval '10 minutes'
            THEN now()
          ELSE private.article_unlock_attempts.window_started_at
        END;

  RETURN;
END;
$$;

REVOKE ALL ON FUNCTION public.unlock_unlisted_article(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.unlock_unlisted_article(TEXT, TEXT) TO anon, authenticated;

-- 6B. set_article_lock: enforce private.is_admin(), bcrypt cost 10, and prevent
--     locking an article without an existing or supplied passcode.
CREATE OR REPLACE FUNCTION public.set_article_lock(
  p_article_id UUID,
  p_unlisted BOOLEAN,
  p_passcode TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_clean_pass TEXT := trim(coalesce(p_passcode, ''));
  v_has_passcode BOOLEAN;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_unlisted THEN
    IF length(v_clean_pass) = 0 AND NOT EXISTS (
      SELECT 1 FROM public.article_locks WHERE article_id = p_article_id
    ) THEN
      RAISE EXCEPTION 'A passcode is required when first locking an unlisted draft.';
    END IF;

    UPDATE public.articles
    SET unlisted = true, published = false
    WHERE id = p_article_id;

    IF length(v_clean_pass) > 0 THEN
      INSERT INTO public.article_locks (article_id, passcode_hash, updated_at)
      VALUES (p_article_id, extensions.crypt(v_clean_pass, extensions.gen_salt('bf', 10)), now())
      ON CONFLICT (article_id) DO UPDATE
        SET passcode_hash = EXCLUDED.passcode_hash,
            updated_at = now();
    END IF;
  ELSE
    UPDATE public.articles
    SET unlisted = false
    WHERE id = p_article_id;

    DELETE FROM public.article_locks
    WHERE article_id = p_article_id;
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.article_locks WHERE article_id = p_article_id
  ) INTO v_has_passcode;

  RETURN jsonb_build_object(
    'unlisted', p_unlisted,
    'has_passcode', v_has_passcode
  );
END;
$$;

REVOKE ALL ON FUNCTION public.set_article_lock(UUID, BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_article_lock(UUID, BOOLEAN, TEXT) TO authenticated;

-- 6C. get_articles_lock_status: enforce private.is_admin()
CREATE OR REPLACE FUNCTION public.get_articles_lock_status()
RETURNS TABLE (
  article_id UUID,
  has_passcode BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT l.article_id, true AS has_passcode
  FROM public.article_locks l;
END;
$$;

REVOKE ALL ON FUNCTION public.get_articles_lock_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_articles_lock_status() TO authenticated;

-- ============================================================================
-- 7. INDEX CLEANUP & QUERY PERFORMANCE INDEXES
-- ============================================================================
-- Drop redundant indexes that duplicate UNIQUE / PRIMARY KEY indexes
DROP INDEX IF EXISTS public.idx_articles_slug;
DROP INDEX IF EXISTS public.idx_song_of_the_day_date_desc;

-- Unindexed foreign key on song_of_the_day(spin_id)
CREATE INDEX IF NOT EXISTS idx_song_of_the_day_spin_id
  ON public.song_of_the_day (spin_id)
  WHERE spin_id IS NOT NULL;

-- Partial index matching homepage feed query (published = true AND unlisted = false)
CREATE INDEX IF NOT EXISTS idx_articles_public_feed
  ON public.articles (published_at DESC NULLS LAST, created_at DESC)
  WHERE published = true AND unlisted = false;

-- Studio sidebar ordering index
CREATE INDEX IF NOT EXISTS idx_articles_updated_at_desc
  ON public.articles (updated_at DESC);

-- Conditional indexes on legacy tables
DO $$
BEGIN
  IF to_regclass('public.challenge_backlog') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_challenge_backlog_month_pos
      ON public.challenge_backlog (month, position);
    CREATE INDEX IF NOT EXISTS idx_challenge_backlog_title
      ON public.challenge_backlog (title);
  END IF;

  IF to_regclass('public.spins') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_spins_title
      ON public.spins (title);
  END IF;

  IF to_regclass('public.spin_comments') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_spin_comments_spin_status_created
      ON public.spin_comments (spin_id, status, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_spin_comments_pending_created
      ON public.spin_comments (created_at ASC)
      WHERE status = 'pending';
  END IF;
END;
$$;

COMMIT;
