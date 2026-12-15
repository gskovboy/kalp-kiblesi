-- Ensure anon and authenticated roles have required table and RPC grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.dua_posts TO anon, authenticated;
GRANT SELECT, INSERT ON public.dua_comments TO anon, authenticated;
GRANT INSERT ON public.dua_reports TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_amin_count(UUID) TO anon, authenticated;
