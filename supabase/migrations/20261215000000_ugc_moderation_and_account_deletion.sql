-- UGC Moderation (Dua reports) & In-App Account Deletion RPC

CREATE TABLE IF NOT EXISTS dua_reports (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id          UUID REFERENCES dua_posts(id) ON DELETE CASCADE,
  comment_id       UUID REFERENCES dua_comments(id) ON DELETE CASCADE,
  reason           TEXT NOT NULL,
  details          TEXT,
  reporter_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT dua_reports_target_check CHECK (post_id IS NOT NULL OR comment_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_dua_reports_post_id ON dua_reports (post_id);
CREATE INDEX IF NOT EXISTS idx_dua_reports_created_at ON dua_reports (created_at DESC);

ALTER TABLE dua_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert dua reports"
  ON dua_reports FOR INSERT
  WITH CHECK (true);

-- Authenticated user self-deletion fallback RPC
CREATE OR REPLACE FUNCTION delete_own_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM auth.users WHERE id = uid;
END;
$$;

REVOKE ALL ON FUNCTION delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION delete_own_account() TO authenticated;
