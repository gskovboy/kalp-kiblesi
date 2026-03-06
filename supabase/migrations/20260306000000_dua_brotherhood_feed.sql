-- Migration: Dua Brotherhood Community Feed
-- Creates dua_posts and dua_comments tables with RLS policies

-- ============================================================
-- dua_posts table
-- ============================================================
CREATE TABLE IF NOT EXISTS dua_posts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content     TEXT NOT NULL,
  author_name TEXT NOT NULL,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  amin_count  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE dua_posts ENABLE ROW LEVEL SECURITY;

-- Anyone can read posts
CREATE POLICY "dua_posts_select"
  ON dua_posts FOR SELECT
  USING (true);

-- Anyone can insert posts (community feed – no auth required)
CREATE POLICY "dua_posts_insert"
  ON dua_posts FOR INSERT
  WITH CHECK (true);

-- Amin count can be incremented by anyone
CREATE POLICY "dua_posts_update_amin"
  ON dua_posts FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- ============================================================
-- dua_comments table
-- ============================================================
CREATE TABLE IF NOT EXISTS dua_comments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     UUID NOT NULL REFERENCES dua_posts(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  author_name TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE dua_comments ENABLE ROW LEVEL SECURITY;

-- Anyone can read comments
CREATE POLICY "dua_comments_select"
  ON dua_comments FOR SELECT
  USING (true);

-- Anyone can insert comments
CREATE POLICY "dua_comments_insert"
  ON dua_comments FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS dua_posts_created_at_idx
  ON dua_posts (created_at DESC);

CREATE INDEX IF NOT EXISTS dua_comments_post_id_idx
  ON dua_comments (post_id);

CREATE INDEX IF NOT EXISTS dua_comments_created_at_idx
  ON dua_comments (created_at ASC);
