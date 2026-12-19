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

export const MAX_DUA_TEXT_LENGTH = 500;
export const MAX_AUTHOR_NAME_LENGTH = 60;
export const DUA_RETENTION_MONTHS = 3;

export function getDuaRetentionCutoffIso(): string {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - DUA_RETENTION_MONTHS);
  return cutoff.toISOString();
}

export interface DuaPost {
  id: string;
  user_id?: string | null;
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
  user_id?: string | null;
  content: string;
  author_name: string;
  created_at: string;
}

export interface DuaPostWithComments extends DuaPost {
  comments: DuaComment[];
}

export interface UserDuaComment extends DuaComment {
  post_content?: string | null;
  post_author_name?: string | null;
  post_is_anonymous?: boolean | null;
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
    .gte('created_at', getDuaRetentionCutoffIso())
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch dua posts: ${error.message}`);
  return data ?? [];
}

export async function fetchMyDuaPosts(): Promise<DuaPost[]> {
  if (!isSupabaseConfigured) return [];
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return [];
  const { data, error } = await supabase
    .from('dua_posts')
    .select('*')
    .eq('user_id', user.id)
    .gte('created_at', getDuaRetentionCutoffIso())
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Paylaşımlarınız yüklenemedi: ${error.message}`);
  return data ?? [];
}

export async function fetchDuaPostWithComments(postId: string): Promise<DuaPostWithComments> {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const cutoffIso = getDuaRetentionCutoffIso();
  const { data: post, error: postError } = await supabase
    .from('dua_posts')
    .select('*')
    .eq('id', postId)
    .gte('created_at', cutoffIso)
    .single();
  if (postError) throw new Error(`Failed to fetch dua post: ${postError.message}`);

  const { data: comments, error: commentsError } = await supabase
    .from('dua_comments')
    .select('*')
    .eq('post_id', postId)
    .gte('created_at', cutoffIso)
    .order('created_at', { ascending: true });
  if (commentsError) throw new Error(`Failed to fetch comments: ${commentsError.message}`);

  return { ...post, comments: comments ?? [] };
}

export async function createDuaPost(input: CreatePostInput): Promise<DuaPost> {
  if (!isSupabaseConfigured) throw new Error('Supabase bağlantısı yapılandırılmadı.');
  const user = await requireAuthenticatedSession();

  const trimmedContent = input.content.trim();
  const trimmedAuthor = input.author_name.trim();
  if (!trimmedContent || trimmedContent.length > MAX_DUA_TEXT_LENGTH) {
    throw new Error(`Dua metni 1 ile ${MAX_DUA_TEXT_LENGTH} karakter arasında olmalıdır.`);
  }
  if (!trimmedAuthor || trimmedAuthor.length > MAX_AUTHOR_NAME_LENGTH) {
    throw new Error(`Adınız 1 ile ${MAX_AUTHOR_NAME_LENGTH} karakter arasında olmalıdır.`);
  }

  const moderation = validateDuaText(
    trimmedContent,
    input.is_anonymous ? undefined : trimmedAuthor
  );
  if (moderation.hasProfanity) {
    throw new ProfanityError(
      moderation.reason ??
        'Paylaşımınız uygunsuz veya argo ifadeler içerdiği için gönderilemedi.'
    );
  }

  const basePayload = {
    user_id: user.id,
    content: trimmedContent,
    author_name: trimmedAuthor,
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
    throw new Error(`Amin sayısı güncellenemedi: ${error.message}`);
  }
  return data as number;
}

export async function deleteDuaPost(postId: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase bağlantısı yapılandırılmadı.');
  const user = await requireAuthenticatedSession();
  const { error } = await supabase
    .from('dua_posts')
    .delete()
    .eq('id', postId)
    .eq('user_id', user.id);
  if (error) {
    throw new Error(`Paylaşım silinemedi: ${error.message}`);
  }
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
    .gte('created_at', getDuaRetentionCutoffIso())
    .order('created_at', { ascending: true });
  if (error) throw new Error(`Failed to fetch comments: ${error.message}`);
  return data ?? [];
}

export async function fetchMyDuaComments(): Promise<UserDuaComment[]> {
  if (!isSupabaseConfigured) return [];
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return [];

  const cutoffIso = getDuaRetentionCutoffIso();
  const { data, error } = await supabase
    .from('dua_comments')
    .select('*, dua_posts(content, author_name, is_anonymous)')
    .eq('user_id', user.id)
    .gte('created_at', cutoffIso)
    .order('created_at', { ascending: false });

  if (!error && Array.isArray(data)) {
    return data.map((row) => {
      const parent = Array.isArray(row.dua_posts) ? row.dua_posts[0] : row.dua_posts;
      return {
        id: row.id,
        post_id: row.post_id,
        user_id: row.user_id,
        content: row.content,
        author_name: row.author_name,
        created_at: row.created_at,
        post_content: parent?.content ?? null,
        post_author_name: parent?.author_name ?? null,
        post_is_anonymous: parent?.is_anonymous ?? null,
      };
    });
  }

  const fallback = await supabase
    .from('dua_comments')
    .select('*')
    .eq('user_id', user.id)
    .gte('created_at', cutoffIso)
    .order('created_at', { ascending: false });
  if (fallback.error) {
    throw new Error(`Yorumlarınız yüklenemedi: ${fallback.error.message}`);
  }
  return fallback.data ?? [];
}

export async function createDuaComment(input: CreateCommentInput): Promise<DuaComment> {
  if (!isSupabaseConfigured) throw new Error('Supabase bağlantısı yapılandırılmadı.');
  const user = await requireAuthenticatedSession();

  const trimmedContent = input.content.trim();
  const trimmedAuthor = input.author_name.trim();
  if (!trimmedContent || trimmedContent.length > MAX_DUA_TEXT_LENGTH) {
    throw new Error(`Yorum 1 ile ${MAX_DUA_TEXT_LENGTH} karakter arasında olmalıdır.`);
  }
  if (!trimmedAuthor || trimmedAuthor.length > MAX_AUTHOR_NAME_LENGTH) {
    throw new Error(`Adınız 1 ile ${MAX_AUTHOR_NAME_LENGTH} karakter arasında olmalıdır.`);
  }

  const moderation = validateDuaText(trimmedContent, trimmedAuthor);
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
      user_id: user.id,
      content: trimmedContent,
      author_name: trimmedAuthor,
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

export async function deleteDuaComment(commentId: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase bağlantısı yapılandırılmadı.');
  const user = await requireAuthenticatedSession();
  const { error } = await supabase
    .from('dua_comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', user.id);
  if (error) {
    throw new Error(`Yorum silinemedi: ${error.message}`);
  }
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
