import { supabase, isSupabaseConfigured } from './supabase';

// ============================================================
// Types
// ============================================================

export interface DuaPost {
  id: string;
  content: string;
  author_name: string;
  is_anonymous: boolean;
  amin_count: number;
  created_at: string;
}

export interface DuaComment {
  id: string;
  post_id: string;
  content: string;
  author_name: string;
  created_at: string;
}

export interface DuaPostWithComments extends DuaPost {
  comments: DuaComment[];
}

export interface CreatePostInput {
  content: string;
  author_name: string;
  is_anonymous?: boolean;
}

export interface CreateCommentInput {
  post_id: string;
  content: string;
  author_name: string;
}

// ============================================================
// Posts
// ============================================================

export async function fetchDuaPosts(): Promise<DuaPost[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('dua_posts')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch dua posts: ${error.message}`);
  return data ?? [];
}

export async function fetchDuaPostWithComments(postId: string): Promise<DuaPostWithComments> {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { data: post, error: postError } = await supabase
    .from('dua_posts')
    .select('*')
    .eq('id', postId)
    .single();
  if (postError) throw new Error(`Failed to fetch dua post: ${postError.message}`);

  const { data: comments, error: commentsError } = await supabase
    .from('dua_comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (commentsError) throw new Error(`Failed to fetch comments: ${commentsError.message}`);

  return { ...post, comments: comments ?? [] };
}

export async function createDuaPost(input: CreatePostInput): Promise<DuaPost> {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('dua_posts')
    .insert({
      content: input.content.trim(),
      author_name: input.author_name.trim(),
      is_anonymous: input.is_anonymous ?? false,
      amin_count: 0,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create dua post: ${error.message}`);
  return data;
}

export async function incrementAminCount(postId: string): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const { data, error } = await supabase.rpc('increment_amin_count', { post_id: postId });
  if (error) {
    const { data: post, error: fetchError } = await supabase
      .from('dua_posts')
      .select('amin_count')
      .eq('id', postId)
      .single();
    if (fetchError) throw new Error(`Failed to fetch post: ${fetchError.message}`);
    const newCount = (post.amin_count ?? 0) + 1;
    const { error: updateError } = await supabase
      .from('dua_posts')
      .update({ amin_count: newCount })
      .eq('id', postId);
    if (updateError) throw new Error(`Failed to increment amin: ${updateError.message}`);
    return newCount;
  }
  return data as number;
}

// ============================================================
// Comments
// ============================================================

export async function fetchDuaComments(postId: string): Promise<DuaComment[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('dua_comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(`Failed to fetch comments: ${error.message}`);
  return data ?? [];
}

export async function createDuaComment(input: CreateCommentInput): Promise<DuaComment> {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('dua_comments')
    .insert({
      post_id: input.post_id,
      content: input.content.trim(),
      author_name: input.author_name.trim(),
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create comment: ${error.message}`);
  return data;
}

// ============================================================
// Real-time subscriptions
// ============================================================

export function subscribeToDuaPosts(onInsert: (post: DuaPost) => void): () => void {
  if (!isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel('dua_posts_feed')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dua_posts' }, (payload) => {
      onInsert(payload.new as DuaPost);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'dua_posts' }, (payload) => {
      onInsert(payload.new as DuaPost);
    })
    .subscribe();
  return () => { channel.unsubscribe(); };
}

export function subscribeToDuaComments(postId: string, onInsert: (comment: DuaComment) => void): () => void {
  if (!isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel(`dua_comments_${postId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'dua_comments',
      filter: `post_id=eq.${postId}`,
    }, (payload) => {
      onInsert(payload.new as DuaComment);
    })
    .subscribe();
  return () => { channel.unsubscribe(); };
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'Az önce';
  if (diffMins < 60) return `${diffMins} dakika önce`;
  if (diffHours < 24) return `${diffHours} saat önce`;
  if (diffDays < 7) return `${diffDays} gün önce`;
  return date.toLocaleDateString('tr-TR');
}
