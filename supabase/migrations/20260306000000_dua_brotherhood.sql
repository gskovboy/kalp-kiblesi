-- Dua Brotherhood community feed tables

CREATE TABLE IF NOT EXISTS dua_posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content      TEXT NOT NULL,
  author_name  TEXT NOT NULL,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  amin_count   INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dua_comments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     UUID NOT NULL REFERENCES dua_posts(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  author_name TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_dua_posts_created_at ON dua_posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dua_comments_post_id ON dua_comments (post_id);
CREATE INDEX IF NOT EXISTS idx_dua_comments_created_at ON dua_comments (created_at ASC);

-- Enable RLS
ALTER TABLE dua_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE dua_comments ENABLE ROW LEVEL SECURITY;

-- Policies - open community feed (anyone can read and post)
CREATE POLICY "Anyone can read dua posts"
  ON dua_posts FOR SELECT USING (true);

CREATE POLICY "Anyone can insert dua posts"
  ON dua_posts FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update dua posts amin count"
  ON dua_posts FOR UPDATE USING (true);

CREATE POLICY "Anyone can read dua comments"
  ON dua_comments FOR SELECT USING (true);

CREATE POLICY "Anyone can insert dua comments"
  ON dua_comments FOR INSERT WITH CHECK (true);

-- RPC function to increment amin count atomically
CREATE OR REPLACE FUNCTION increment_amin_count(post_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE dua_posts
  SET amin_count = amin_count + 1
  WHERE id = post_id
  RETURNING amin_count INTO new_count;
  RETURN new_count;
END;
$$;
