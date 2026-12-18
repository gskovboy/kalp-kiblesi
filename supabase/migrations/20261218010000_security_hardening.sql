-- Comprehensive Supabase Security Hardening
-- 1. Lock down UPDATE on dua_posts (Amin counter must go through SECURITY DEFINER RPC)
-- 2. Allow authenticated users to DELETE their own dua_posts and dua_comments
-- 3. Tighten INSERT RLS policies so user_id cannot be spoofed
-- 4. Enforce content/author length limits via CHECK constraints
-- 5. Enforce server-side profanity/slang moderation via BEFORE INSERT/UPDATE trigger
-- 6. Harden dua_reports against anonymous spam & duplicate flooding

-- ============================================================
-- 1. Lock down dua_posts UPDATE & harden increment_amin_count
-- ============================================================
REVOKE UPDATE ON public.dua_posts FROM anon, authenticated;

DROP POLICY IF EXISTS "Anyone can update dua posts amin count" ON public.dua_posts;
DROP POLICY IF EXISTS "dua_posts_update_amin" ON public.dua_posts;

CREATE OR REPLACE FUNCTION public.increment_amin_count(post_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE public.dua_posts
  SET amin_count = amin_count + 1
  WHERE id = post_id
  RETURNING amin_count INTO new_count;

  IF new_count IS NULL THEN
    RAISE EXCEPTION 'Dua post not found';
  END IF;

  RETURN new_count;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_amin_count(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_amin_count(UUID) TO anon, authenticated;

-- ============================================================
-- 2. Tighten INSERT policies & allow owners to DELETE own UGC
-- ============================================================
GRANT DELETE ON public.dua_posts TO authenticated;
GRANT DELETE ON public.dua_comments TO authenticated;

DROP POLICY IF EXISTS "Authenticated users can insert dua posts" ON public.dua_posts;
CREATE POLICY "Authenticated users can insert dua posts"
  ON public.dua_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (user_id IS NULL OR user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Authenticated users can delete own dua posts" ON public.dua_posts;
CREATE POLICY "Authenticated users can delete own dua posts"
  ON public.dua_posts
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can insert dua comments" ON public.dua_comments;
CREATE POLICY "Authenticated users can insert dua comments"
  ON public.dua_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (user_id IS NULL OR user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Authenticated users can delete own dua comments" ON public.dua_comments;
CREATE POLICY "Authenticated users can delete own dua comments"
  ON public.dua_comments
  FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- ============================================================
-- 3. Content & author length CHECK constraints (NOT VALID preserves legacy rows)
-- ============================================================
ALTER TABLE public.dua_posts
  DROP CONSTRAINT IF EXISTS dua_posts_content_length_check;
ALTER TABLE public.dua_posts
  ADD CONSTRAINT dua_posts_content_length_check
  CHECK (char_length(btrim(content)) BETWEEN 1 AND 500) NOT VALID;

ALTER TABLE public.dua_posts
  DROP CONSTRAINT IF EXISTS dua_posts_author_length_check;
ALTER TABLE public.dua_posts
  ADD CONSTRAINT dua_posts_author_length_check
  CHECK (char_length(btrim(author_name)) BETWEEN 1 AND 60) NOT VALID;

ALTER TABLE public.dua_comments
  DROP CONSTRAINT IF EXISTS dua_comments_content_length_check;
ALTER TABLE public.dua_comments
  ADD CONSTRAINT dua_comments_content_length_check
  CHECK (char_length(btrim(content)) BETWEEN 1 AND 500) NOT VALID;

ALTER TABLE public.dua_comments
  DROP CONSTRAINT IF EXISTS dua_comments_author_length_check;
ALTER TABLE public.dua_comments
  ADD CONSTRAINT dua_comments_author_length_check
  CHECK (char_length(btrim(author_name)) BETWEEN 1 AND 60) NOT VALID;

-- ============================================================
-- 4. Server-side profanity/slang moderation trigger
-- ============================================================
CREATE OR REPLACE FUNCTION public.contains_profanity_server(input_text TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  normalized TEXT;
  compact TEXT;
BEGIN
  IF input_text IS NULL OR btrim(input_text) = '' THEN
    RETURN FALSE;
  END IF;

  -- Preserve Turkish İ -> i and I -> ı before ASCII transliteration + leetspeak normalization
  normalized := replace(input_text, 'İ', 'i');
  normalized := replace(normalized, 'I', 'ı');
  normalized := lower(normalized);
  normalized := translate(normalized, 'şğüöç0134@$57', 'sguocoieaasst');

  -- Whole-token check (protects words like amin, eksik, zikir, fikir, sıkıntı, Amina, samimi)
  IF normalized ~ '(^|[^a-zı])(amk+|aq+|mk+|o+c+|amc[iı]k[a-zı]*|amın(a|da|dan|i|ı)?|am[iı]n[aı]?(koy|kod|s[iı]k|sok)[a-zı]*|amuna[a-zı]*|orosp[uı][a-zı]*|orosb[uı][a-zı]*|kahpe[a-zı]*|kaltak[a-zı]*|surtuk[a-zı]*|pezeven[kg][a-zı]*|gavat[a-zı]*|yavsak[a-zı]*|yarr?[a]k[a-zı]*|tass?ak[a-zı]*|tasak[a-zı]*|got(u|un|um|e|ler|veren|lek)?|pic(in|im|ler|i|e)?|sik(im|in|ik|ti|tir|er|eyim|em|is|iyor|mis|ecek|me|le)?|siktir[a-zı]*|sikerim[a-zı]*|sikeyim[a-zı]*|ibne[a-zı]*|pust[a-zı]*|fahise[a-zı]*|escort|eskort|dalyarak[a-zı]*|dangalak[a-zı]*|gerizekal[a-zı]*|salak(lar|ca|lik|sin|s[iı]n)?|aptal(lar|ca|lik|sin|s[iı]n)?|serefsiz[a-zı]*|namussuz[a-zı]*|haysiyetsiz[a-zı]*|bok(tan|lu|um|un|a|u)?|fuck[a-z]*|shit[a-z]*|bitch[a-z]*|asshole[a-z]*|bastard[a-z]*|whore[a-z]*|slut[a-z]*|cunt[a-z]*|motherfucker[a-z]*)([^a-zı]|$)' THEN
    RETURN TRUE;
  END IF;

  -- Compact check for punctuated obfuscation (e.g. "s.i.k.t.i.r", "o r o s p u")
  compact := regexp_replace(normalized, '[^a-zı]', '', 'g');
  IF compact ~ '(orospu|orosbu|pezevenk|yavsak|amcik|aminakoy|siktir|sikeyim|sikerim|gotveren|dalyarak|yarrak|tassak|gerizekali|motherfucker|asshole)' THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_dua_post_moderation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.contains_profanity_server(NEW.content) THEN
    RAISE EXCEPTION 'Paylaşımınız uygunsuz veya argo ifadeler içerdiği için gönderilemedi.'
      USING ERRCODE = 'check_violation';
  END IF;

  IF COALESCE(NEW.is_anonymous, FALSE) = FALSE
     AND public.contains_profanity_server(NEW.author_name) THEN
    RAISE EXCEPTION 'Kullanıcı adı uygunsuz veya argo ifadeler içeremez.'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_dua_comment_moderation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.contains_profanity_server(NEW.content) THEN
    RAISE EXCEPTION 'Yorumunuz uygunsuz veya argo ifadeler içerdiği için gönderilemedi.'
      USING ERRCODE = 'check_violation';
  END IF;

  IF public.contains_profanity_server(NEW.author_name) THEN
    RAISE EXCEPTION 'Kullanıcı adı uygunsuz veya argo ifadeler içeremez.'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_dua_posts_moderation ON public.dua_posts;
CREATE TRIGGER trg_dua_posts_moderation
  BEFORE INSERT OR UPDATE ON public.dua_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_dua_post_moderation();

DROP TRIGGER IF EXISTS trg_dua_comments_moderation ON public.dua_comments;
CREATE TRIGGER trg_dua_comments_moderation
  BEFORE INSERT OR UPDATE ON public.dua_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_dua_comment_moderation();

-- ============================================================
-- 5. Harden dua_reports against anonymous spam & duplicate reports
-- ============================================================
ALTER TABLE public.dua_reports
  ALTER COLUMN reporter_user_id SET DEFAULT auth.uid();

ALTER TABLE public.dua_reports
  DROP CONSTRAINT IF EXISTS dua_reports_reason_length_check;
ALTER TABLE public.dua_reports
  ADD CONSTRAINT dua_reports_reason_length_check
  CHECK (char_length(btrim(reason)) BETWEEN 1 AND 120) NOT VALID;

ALTER TABLE public.dua_reports
  DROP CONSTRAINT IF EXISTS dua_reports_details_length_check;
ALTER TABLE public.dua_reports
  ADD CONSTRAINT dua_reports_details_length_check
  CHECK (details IS NULL OR char_length(details) <= 500) NOT VALID;

REVOKE INSERT ON public.dua_reports FROM anon;
GRANT INSERT ON public.dua_reports TO authenticated;

DROP POLICY IF EXISTS "Anyone can insert dua reports" ON public.dua_reports;
DROP POLICY IF EXISTS "Authenticated users can insert dua reports" ON public.dua_reports;
CREATE POLICY "Authenticated users can insert dua reports"
  ON public.dua_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (reporter_user_id IS NULL OR reporter_user_id = auth.uid())
  );

-- Prevent a user from flooding duplicate reports on the same post/comment
CREATE UNIQUE INDEX IF NOT EXISTS idx_dua_reports_unique_post_reporter
  ON public.dua_reports (post_id, reporter_user_id)
  WHERE post_id IS NOT NULL AND reporter_user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_dua_reports_unique_comment_reporter
  ON public.dua_reports (comment_id, reporter_user_id)
  WHERE comment_id IS NOT NULL AND reporter_user_id IS NOT NULL;
