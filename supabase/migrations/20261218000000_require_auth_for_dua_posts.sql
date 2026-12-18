-- Require authenticated users to insert Dua Kardeşliği posts and comments

-- Track optional author user_id while preserving existing rows and anonymous display option
ALTER TABLE public.dua_posts
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

ALTER TABLE public.dua_comments
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

-- Revoke anonymous INSERT grants so unauthenticated clients cannot insert directly
REVOKE INSERT ON public.dua_posts FROM anon;
REVOKE INSERT ON public.dua_comments FROM anon;

GRANT SELECT ON public.dua_posts TO anon, authenticated;
GRANT INSERT ON public.dua_posts TO authenticated;

GRANT SELECT ON public.dua_comments TO anon, authenticated;
GRANT INSERT ON public.dua_comments TO authenticated;

-- Replace permissive INSERT policies on dua_posts
DROP POLICY IF EXISTS "Anyone can insert dua posts" ON public.dua_posts;
DROP POLICY IF EXISTS "dua_posts_insert" ON public.dua_posts;
DROP POLICY IF EXISTS "Authenticated users can insert dua posts" ON public.dua_posts;

CREATE POLICY "Authenticated users can insert dua posts"
  ON public.dua_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Replace permissive INSERT policies on dua_comments
DROP POLICY IF EXISTS "Anyone can insert dua comments" ON public.dua_comments;
DROP POLICY IF EXISTS "dua_comments_insert" ON public.dua_comments;
DROP POLICY IF EXISTS "Authenticated users can insert dua comments" ON public.dua_comments;

CREATE POLICY "Authenticated users can insert dua comments"
  ON public.dua_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);
