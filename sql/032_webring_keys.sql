-- ============================================================================
-- SosaSpeaks Migration 032 — Aero Keyring Webring Bookmarks Table
-- Run once in Supabase Dashboard -> SQL Editor (idempotent)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.webring_keys (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  note TEXT,
  categories TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  favicon_url TEXT,
  accent_color TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_webring_keys_sort
  ON public.webring_keys (sort_order ASC, id ASC);

ALTER TABLE public.webring_keys ENABLE ROW LEVEL SECURITY;

-- Explicit table & sequence grants (required in addition to RLS policies)
GRANT SELECT ON TABLE public.webring_keys TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.webring_keys TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.webring_keys_id_seq TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'webring_keys' AND policyname = 'Public read webring_keys'
  ) THEN
    CREATE POLICY "Public read webring_keys"
      ON public.webring_keys
      FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'webring_keys' AND policyname = 'Admin manage webring_keys'
  ) THEN
    CREATE POLICY "Admin manage webring_keys"
      ON public.webring_keys
      FOR ALL
      TO authenticated
      USING ((SELECT private.is_admin()))
      WITH CHECK ((SELECT private.is_admin()));
  END IF;
END $$;

-- Seed 5 starter keys only if the table is completely empty (editable/deletable in Admin UI)
INSERT INTO public.webring_keys (title, url, note, categories, accent_color, sort_order)
SELECT v.title, v.url, v.note, v.categories, v.accent_color, v.sort_order
FROM (
  VALUES
    (
      'RateYourMusic',
      'https://rateyourmusic.com',
      'The backbone of my genre taxonomy, scene rabbit holes, and late-night discography digging.',
      ARRAY['Music & Archives', 'Tools & Utilities'],
      '#2563eb',
      1
    ),
    (
      'Frutiger Aero Archive',
      'https://frutigeraeroarchive.org',
      'Preserved 2004–2013 wallpapers, Win7 glass icons, and glossy UI relics from the hopeful internet.',
      ARRAY['Old Web & Design'],
      '#10b981',
      2
    ),
    (
      'The Paris Review',
      'https://www.theparisreview.org/interviews',
      'Unmatched long-form craft interviews with poets and novelists on notebooks, revision, and rhythm.',
      ARRAY['Essays & Zines'],
      '#e11d48',
      3
    ),
    (
      'Radiooooo',
      'https://radiooooo.com',
      'Pick any country and decade since 1900 and listen to local crate-digging gems from that era.',
      ARRAY['Radio & Audio', 'Music & Archives'],
      '#d97706',
      4
    ),
    (
      'NTS Infinite Mixtapes',
      'https://www.nts.live/infinite-mixtapes',
      '24/7 themed streams for writing and reading late at night.',
      ARRAY['Radio & Audio', 'Music & Archives'],
      '#1e293b',
      5
    )
) AS v(title, url, note, categories, accent_color, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.webring_keys LIMIT 1);
