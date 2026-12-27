-- 025_top_list_snapshots.sql
-- Named Snapshots for Top 100 Albums & Top 50 Artists (idempotent)
-- Run in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.top_list_snapshots (
  id BIGSERIAL PRIMARY KEY,
  list_type TEXT NOT NULL CHECK (list_type IN ('albums', 'artists')),
  label TEXT NOT NULL,
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_top_list_snapshots_type_date
  ON public.top_list_snapshots (list_type, snapshot_date DESC, id DESC);

ALTER TABLE public.top_list_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read top_list_snapshots" ON public.top_list_snapshots;
CREATE POLICY "Public read top_list_snapshots"
  ON public.top_list_snapshots FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin insert top_list_snapshots" ON public.top_list_snapshots;
CREATE POLICY "Admin insert top_list_snapshots"
  ON public.top_list_snapshots FOR INSERT
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin update top_list_snapshots" ON public.top_list_snapshots;
CREATE POLICY "Admin update top_list_snapshots"
  ON public.top_list_snapshots FOR UPDATE
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admin delete top_list_snapshots" ON public.top_list_snapshots;
CREATE POLICY "Admin delete top_list_snapshots"
  ON public.top_list_snapshots FOR DELETE
  USING ((SELECT private.is_admin()));

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.top_list_snapshots TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.top_list_snapshots TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.top_list_snapshots_id_seq TO authenticated;
