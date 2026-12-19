-- Dua Brotherhood 3-Month Retention Policy & Profile History Indexes
-- 1. Ensure user_id defaults to auth.uid() on dua_posts and dua_comments
-- 2. Add indexes for fast user message history lookups in Profile
-- 3. Enforce 3-month visibility in SELECT RLS policies
-- 4. Purge messages older than 3 months on insert & via optional pg_cron daily schedule

-- ============================================================
-- 1. Ensure user_id default & profile history indexes
-- ============================================================
ALTER TABLE public.dua_posts
  ALTER COLUMN user_id SET DEFAULT auth.uid();

ALTER TABLE public.dua_comments
  ALTER COLUMN user_id SET DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_dua_posts_user_created_at
  ON public.dua_posts (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dua_comments_user_created_at
  ON public.dua_comments (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dua_comments_created_at_desc
  ON public.dua_comments (created_at DESC);

-- ============================================================
-- 2. Enforce 3-month maximum retention in SELECT policies
-- ============================================================
DROP POLICY IF EXISTS "Anyone can read dua posts" ON public.dua_posts;
CREATE POLICY "Anyone can read dua posts"
  ON public.dua_posts
  FOR SELECT
  USING (created_at >= NOW() - INTERVAL '3 months');

DROP POLICY IF EXISTS "Anyone can read dua comments" ON public.dua_comments;
CREATE POLICY "Anyone can read dua comments"
  ON public.dua_comments
  FOR SELECT
  USING (created_at >= NOW() - INTERVAL '3 months');

-- ============================================================
-- 3. Automatic physical cleanup for messages older than 3 months
-- ============================================================
CREATE OR REPLACE FUNCTION public.cleanup_expired_dua_messages()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_comments INTEGER := 0;
  deleted_posts INTEGER := 0;
  cutoff TIMESTAMPTZ := NOW() - INTERVAL '3 months';
BEGIN
  DELETE FROM public.dua_comments
  WHERE created_at < cutoff;
  GET DIAGNOSTICS deleted_comments = ROW_COUNT;

  DELETE FROM public.dua_posts
  WHERE created_at < cutoff;
  GET DIAGNOSTICS deleted_posts = ROW_COUNT;

  RETURN deleted_posts + deleted_comments;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_dua_messages() FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.trigger_cleanup_expired_dua_messages()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.cleanup_expired_dua_messages();
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_dua_posts_cleanup_expired ON public.dua_posts;
CREATE TRIGGER trg_dua_posts_cleanup_expired
  AFTER INSERT ON public.dua_posts
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_cleanup_expired_dua_messages();

DROP TRIGGER IF EXISTS trg_dua_comments_cleanup_expired ON public.dua_comments;
CREATE TRIGGER trg_dua_comments_cleanup_expired
  AFTER INSERT ON public.dua_comments
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_cleanup_expired_dua_messages();

-- Immediate cleanup of existing rows older than 3 months
SELECT public.cleanup_expired_dua_messages();

-- Optional daily pg_cron cleanup (safe no-op if pg_cron extension is not enabled)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('cleanup_expired_dua_messages_daily');
  END IF;
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'cleanup_expired_dua_messages_daily',
      '30 3 * * *',
      'SELECT public.cleanup_expired_dua_messages();'
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;
