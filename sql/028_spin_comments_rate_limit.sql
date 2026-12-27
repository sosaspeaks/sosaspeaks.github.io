-- ============================================================================
-- SosaSpeaks & SosaSpins Migration 028 — Public Guestbook Rate-Limit Hardening
-- Run once in Supabase Dashboard -> SQL Editor (idempotent)
-- ============================================================================
-- Closes Audit Finding #2 (COST-4):
--   Throttles unauthenticated/public INSERTs into public.spin_comments at the
--   database layer so automated scripts using the public anon key cannot flood
--   the moderation queue or bloat table storage.
--
-- Limits enforced for non-admin inserts:
--   - Max 3 pending comments on the same spin within 5 minutes
--   - Max 15 pending comments site-wide within 5 minutes
--   - Max 100 total unmoderated pending comments in the queue
--   - Blocks duplicate text on the same spin within 10 minutes
-- ============================================================================

BEGIN;

-- Fast index for sliding-window pending count checks
CREATE INDEX IF NOT EXISTS idx_spin_comments_pending_created
  ON public.spin_comments (status, created_at DESC)
  WHERE status = 'pending';

CREATE OR REPLACE FUNCTION private.enforce_spin_comment_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_recent_spin_count INTEGER;
  v_recent_global_count INTEGER;
  v_total_pending INTEGER;
  v_dup_exists BOOLEAN;
BEGIN
  -- Never throttle verified admins
  IF (SELECT private.is_admin()) THEN
    RETURN NEW;
  END IF;

  -- Force pending status defensively
  NEW.status := 'pending';

  -- 1. Block duplicate comment text on the same spin within 10 minutes
  SELECT EXISTS (
    SELECT 1
    FROM public.spin_comments
    WHERE spin_id = NEW.spin_id
      AND created_at >= now() - INTERVAL '10 minutes'
      AND lower(trim(coalesce(comment_text, ''))) = lower(trim(coalesce(NEW.comment_text, '')))
  ) INTO v_dup_exists;

  IF v_dup_exists THEN
    RAISE EXCEPTION 'Duplicate comment detected. Please wait before submitting again.'
      USING ERRCODE = 'P0001';
  END IF;

  -- 2. Per-spin burst limit (max 3 pending comments per spin in 5 minutes)
  SELECT count(*) INTO v_recent_spin_count
  FROM public.spin_comments
  WHERE spin_id = NEW.spin_id
    AND status = 'pending'
    AND created_at >= now() - INTERVAL '5 minutes';

  IF v_recent_spin_count >= 3 THEN
    RAISE EXCEPTION 'Too many comments on this spin right now. Please try again in a few minutes.'
      USING ERRCODE = 'P0001';
  END IF;

  -- 3. Global 5-minute burst limit (max 15 pending comments site-wide)
  SELECT count(*) INTO v_recent_global_count
  FROM public.spin_comments
  WHERE status = 'pending'
    AND created_at >= now() - INTERVAL '5 minutes';

  IF v_recent_global_count >= 15 THEN
    RAISE EXCEPTION 'Comment queue is temporarily busy. Please try again in a few minutes.'
      USING ERRCODE = 'P0001';
  END IF;

  -- 4. Hard cap on total unmoderated pending queue size (max 100)
  SELECT count(*) INTO v_total_pending
  FROM public.spin_comments
  WHERE status = 'pending';

  IF v_total_pending >= 100 THEN
    RAISE EXCEPTION 'Comment moderation queue is currently full. Please try again later.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.enforce_spin_comment_rate_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_spin_comments_rate_limit ON public.spin_comments;
CREATE TRIGGER trg_spin_comments_rate_limit
  BEFORE INSERT ON public.spin_comments
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_spin_comment_rate_limit();

COMMIT;
