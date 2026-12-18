import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from './supabase';
import { validateDuaText } from './profanityFilter';

export class AuthRequiredError extends Error {
  constructor(message = 'Dua veya yorum paylaşabilmek için üye girişi yapmanız gerekmektedir.') {
    super(message);
    this.name = 'AuthRequiredError';
  }
}

export class ProfanityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProfanityError';
  }
}

async function requireAuthenticatedSession() {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) {
    throw new AuthRequiredError();
  }
  return user;
}

function isAuthRlsError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    error.code === '42501' ||
    msg.includes('row-level security') ||
    msg.includes('permission denied')
  );
}

const BLOCKED_AUTHORS_KEY = '@kalpkiblesi_blocked_authors';
const HIDDEN_POSTS_KEY = '@kalpkiblesi_hidden_posts';
const HIDDEN_COMMENTS_KEY = '@kalpkiblesi_hidden_comments';

// ============================================================
// Types
// ============================================================

export interface DuaPost {
  id: string;
  content: string;
  author_name: string;
  is_anonymous: boolean;
  category?: string;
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
  category?: string;
}

export interface CreateCommentInput {
  post_id: string;
  content: string;
  author_name: string;
}

export interface BlockedAuthor {
  key: string;
  label: string;
}

export const REPORT_REASONS = [
  'Uygunsuz veya saygısız içerik',
  'Spam veya reklam',
  'Nefret söylemi veya taciz',
  'Yanıltıcı veya zararlı içerik',
] as const;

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
  if (!isSupabaseConfigured) throw new Error('Supabase bağlantısı yapılandırılmadı.');
  await requireAuthenticatedSession();

  const moderation = validateDuaText(
    input.content,
    input.is_anonymous ? undefined : input.author_name
  );
  if (moderation.hasProfanity) {
    throw new ProfanityError(
      moderation.reason ??
        'Paylaşımınız uygunsuz veya argo ifadeler içerdiği için gönderilemedi.'
    );
  }

  const basePayload = {
    content: input.content.trim(),
    author_name: input.author_name.trim(),
    is_anonymous: input.is_anonymous ?? false,
    amin_count: 0,
  };

  const payloadWithCategory = input.category
    ? { ...basePayload, category: input.category }
    : basePayload;

  const { data, error } = await supabase
    .from('dua_posts')
    .insert(payloadWithCategory)
    .select()
    .single();

  if (error) {
    if (isAuthRlsError(error)) {
      throw new AuthRequiredError(
        'Oturumunuz sona ermiş olabilir. Paylaşım yapmak için lütfen tekrar giriş yapın.'
      );
    }

    const isMissingCategoryColumn =
      input.category &&
      (error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message.toLowerCase().includes('category'));

    if (isMissingCategoryColumn) {
      const retry = await supabase
        .from('dua_posts')
        .insert(basePayload)
        .select()
        .single();
      if (retry.error) {
        if (isAuthRlsError(retry.error)) {
          throw new AuthRequiredError(
            'Oturumunuz sona ermiş olabilir. Paylaşım yapmak için lütfen tekrar giriş yapın.'
          );
        }
        throw new Error(`Dua paylaşılamadı: ${retry.error.message}`);
      }
      return retry.data;
    }

    throw new Error(`Dua paylaşılamadı: ${error.message}`);
  }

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
  if (!isSupabaseConfigured) throw new Error('Supabase bağlantısı yapılandırılmadı.');
  await requireAuthenticatedSession();

  const moderation = validateDuaText(input.content, input.author_name);
  if (moderation.hasProfanity) {
    throw new ProfanityError(
      moderation.reason ??
        'Yorumunuz uygunsuz veya argo ifadeler içerdiği için gönderilemedi.'
    );
  }

  const { data, error } = await supabase
    .from('dua_comments')
    .insert({
      post_id: input.post_id,
      content: input.content.trim(),
      author_name: input.author_name.trim(),
    })
    .select()
    .single();
  if (error) {
    if (isAuthRlsError(error)) {
      throw new AuthRequiredError(
        'Oturumunuz sona ermiş olabilir. Yorum yazmak için lütfen tekrar giriş yapın.'
      );
    }
    throw new Error(`Yorum gönderilemedi: ${error.message}`);
  }
  return data;
}

// ============================================================
// Moderation (Report & Block)
// ============================================================

export function normalizeAuthorKey(authorName: string): string {
  return authorName.trim().toLocaleLowerCase('tr-TR');
}

export async function getBlockedAuthors(): Promise<BlockedAuthor[]> {
  try {
    const raw = await AsyncStorage.getItem(BLOCKED_AUTHORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function blockAuthor(authorName: string): Promise<BlockedAuthor[]> {
  const key = normalizeAuthorKey(authorName);
  const current = await getBlockedAuthors();
  if (!key || current.some((item) => item.key === key)) return current;
  const next = [...current, { key, label: authorName.trim() }];
  await AsyncStorage.setItem(BLOCKED_AUTHORS_KEY, JSON.stringify(next));
  return next;
}

export async function unblockAuthor(key: string): Promise<BlockedAuthor[]> {
  const current = await getBlockedAuthors();
  const next = current.filter((item) => item.key !== key);
  await AsyncStorage.setItem(BLOCKED_AUTHORS_KEY, JSON.stringify(next));
  return next;
}

export function isAuthorBlocked(authorName: string, blocked: BlockedAuthor[]): boolean {
  const key = normalizeAuthorKey(authorName);
  return blocked.some((item) => item.key === key);
}

async function getIdList(storageKey: string): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function addIdToList(storageKey: string, id: string): Promise<string[]> {
  const current = await getIdList(storageKey);
  if (current.includes(id)) return current;
  const next = [...current, id];
  await AsyncStorage.setItem(storageKey, JSON.stringify(next));
  return next;
}

export const getHiddenPostIds = () => getIdList(HIDDEN_POSTS_KEY);
export const hidePostId = (postId: string) => addIdToList(HIDDEN_POSTS_KEY, postId);
export const getHiddenCommentIds = () => getIdList(HIDDEN_COMMENTS_KEY);
export const hideCommentId = (commentId: string) => addIdToList(HIDDEN_COMMENTS_KEY, commentId);

export async function reportDuaContent(input: {
  postId?: string;
  commentId?: string;
  reason: string;
  details?: string;
}): Promise<void> {
  if (input.postId) {
    await hidePostId(input.postId);
  }
  if (input.commentId) {
    await hideCommentId(input.commentId);
  }

  if (!isSupabaseConfigured) return;

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const reporterId = sessionData.session?.user?.id ?? null;
    await supabase.from('dua_reports').insert({
      post_id: input.postId ?? null,
      comment_id: input.commentId ?? null,
      reason: input.reason,
      details: input.details?.trim() || null,
      reporter_user_id: reporterId,
    });
  } catch {
    // Local hide already applied; ignore if remote table is not yet migrated
  }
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
