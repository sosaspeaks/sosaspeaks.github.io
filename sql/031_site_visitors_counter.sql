-- 031_site_visitors_counter.sql
-- Lightweight, session-deduped site visitor counter for SosaSpeaks global footer.
-- Safe to run multiple times (idempotent).

CREATE TABLE IF NOT EXISTS public.site_counters (
  key TEXT PRIMARY KEY,
  hits BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed the primary site visitor counter row if absent
INSERT INTO public.site_counters (key, hits)
VALUES ('sosaspeaks_total', 0)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.site_counters ENABLE ROW LEVEL SECURITY;

-- Public read-only access (clients read current count when already counted this session)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'site_counters'
      AND policyname = 'Public read site_counters'
  ) THEN
    CREATE POLICY "Public read site_counters"
      ON public.site_counters
      FOR SELECT
      TO anon, authenticated
      USING (true);
  END IF;
END $$;

-- Atomic increment RPC callable by anon/authenticated clients (1 call per browser session)
CREATE OR REPLACE FUNCTION public.increment_site_counter(counter_key TEXT DEFAULT 'sosaspeaks_total')
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_hits BIGINT;
BEGIN
  -- Guard against arbitrary key pollution: only allow known counter keys
  IF counter_key IS DISTINCT FROM 'sosaspeaks_total' THEN
    RAISE EXCEPTION 'Unknown counter key';
  END IF;

  INSERT INTO public.site_counters (key, hits, updated_at)
  VALUES (counter_key, 1, now())
  ON CONFLICT (key)
  DO UPDATE SET
    hits = public.site_counters.hits + 1,
    updated_at = now()
  RETURNING hits INTO next_hits;

  RETURN next_hits;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_site_counter(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_site_counter(TEXT) TO anon, authenticated;
