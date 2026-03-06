import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Switch,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadow } from '@/constants/theme';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  DuaPost,
  fetchDuaPosts,
  createDuaPost,
  incrementAminCount,
  subscribeToDuaPosts,
  formatRelativeTime,
  fetchDuaComments,
  createDuaComment,
  DuaComment,
} from '@/lib/duaFeed';

function DuaPostCard({
  post,
  onAmin,
  onComment,
}: {
  post: DuaPost;
  onAmin: (id: string) => void;
  onComment: (post: DuaPost) => void;
}) {
  const initials = post.is_anonymous
    ? '🤲'
    : post.author_name.slice(0, 2).toUpperCase();
  const displayName = post.is_anonymous ? 'Anonim Kardeş' : post.author_name;

  return (
    <View style={styles.postCard}>
      <View style={styles.postHeader}>
        <View style={[styles.avatar, post.is_anonymous && styles.avatarAnon]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.postMeta}>
          <Text style={styles.authorName}>{displayName}</Text>
          <Text style={styles.postTime}>{formatRelativeTime(post.created_at)}</Text>
        </View>
      </View>
      <Text style={styles.postContent}>{post.content}</Text>
      <View style={styles.postActions}>
        <TouchableOpacity style={styles.aminBtn} onPress={() => onAmin(post.id)}>
          <Text style={styles.aminBtnIcon}>🤲</Text>
          <Text style={styles.aminCount}>Amin ({post.amin_count})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.commentBtn} onPress={() => onComment(post)}>
          <Ionicons name="chatbubble-outline" size={16} color={Colors.textMuted} />
          <Text style={styles.commentBtnText}>Yorum</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function CommentModal({
  post,
  visible,
  onClose,
}: {
  post: DuaPost | null;
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<DuaComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (post && visible) {
      setLoading(true);
      fetchDuaComments(post.id)
        .then(setComments)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [post, visible]);

  const handleSubmit = async () => {
    if (!post || !newComment.trim() || !authorName.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen adınızı ve yorumunuzu girin.');
      return;
    }
    try {
      setSubmitting(true);
      const comment = await createDuaComment({
        post_id: post.id,
        content: newComment.trim(),
        author_name: authorName.trim(),
      });
      setComments((prev) => [...prev, comment]);
      setNewComment('');
    } catch {
      Alert.alert('Hata', 'Yorum gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.modalContainer, { paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Yorumlar</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>
          {post && (
            <View style={styles.modalPostContent}>
              <Text style={styles.modalPostText} numberOfLines={3}>{post.content}</Text>
            </View>
          )}
          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(c) => c.id}
              contentContainerStyle={{ padding: 16, gap: 12 }}
              ListEmptyComponent={
                <View style={styles.emptyComments}>
                  <Text style={styles.emptyCommentsText}>Henüz yorum yok. İlk yorumu sen yap!</Text>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <View style={styles.commentAvatar}>
                    <Text style={styles.commentAvatarText}>{item.author_name.slice(0, 2).toUpperCase()}</Text>
                  </View>
                  <View style={styles.commentBubble}>
                    <Text style={styles.commentAuthor}>{item.author_name}</Text>
                    <Text style={styles.commentContent}>{item.content}</Text>
                  </View>
                </View>
              )}
            />
          )}
          <View style={styles.commentInputArea}>
            <TextInput
              style={styles.commentNameInput}
              placeholder="Adınız"
              value={authorName}
              onChangeText={setAuthorName}
              placeholderTextColor={Colors.textMuted}
            />
            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder="Yorumunuzu yazın..."
                value={newComment}
                onChangeText={setNewComment}
                multiline
                placeholderTextColor={Colors.textMuted}
              />
              <TouchableOpacity
                style={[styles.sendBtn, (!newComment.trim() || !authorName.trim()) && styles.sendBtnDisabled]}
                onPress={handleSubmit}
                disabled={submitting || !newComment.trim() || !authorName.trim()}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="send" size={18} color="#fff" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function DuaScreen() {
  const insets = useSafeAreaInsets();
  const [posts, setPosts] = useState<DuaPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newDua, setNewDua] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPost, setSelectedPost] = useState<DuaPost | null>(null);
  const [showComments, setShowComments] = useState(false);

  const loadPosts = useCallback(async () => {
    try {
      const data = await fetchDuaPosts();
      setPosts(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
    const unsub = subscribeToDuaPosts((post) => {
      setPosts((prev) => {
        const idx = prev.findIndex((p) => p.id === post.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = post;
          return updated;
        }
        return [post, ...prev];
      });
    });
    return unsub;
  }, [loadPosts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPosts();
    setRefreshing(false);
  };

  const handleAmin = async (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, amin_count: p.amin_count + 1 } : p))
    );
    try {
      await incrementAminCount(postId);
    } catch {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, amin_count: p.amin_count - 1 } : p))
      );
    }
  };

  const handleSubmitDua = async () => {
    if (!newDua.trim()) { Alert.alert('Hata', 'Lütfen duanızı yazın.'); return; }
    if (!isAnonymous && !authorName.trim()) { Alert.alert('Hata', 'Lütfen adınızı girin ya da anonim olarak paylaşın.'); return; }
    try {
      setSubmitting(true);
      const post = await createDuaPost({
        content: newDua.trim(),
        author_name: isAnonymous ? 'Anonim' : authorName.trim(),
        is_anonymous: isAnonymous,
      });
      setPosts((prev) => [post, ...prev]);
      setNewDua('');
      setAuthorName('');
      setShowCreate(false);
    } catch {
      Alert.alert('Hata', 'Dua paylaşılamadı. Supabase bağlantısını kontrol edin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Dua Kardeşliği</Text>
          <Text style={styles.headerSubtitle}>Dualarınızı toplulukla paylaşın</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowCreate(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {!isSupabaseConfigured && (
        <View style={styles.noSupabaseBanner}>
          <Ionicons name="cloud-offline-outline" size={20} color={Colors.warning} />
          <Text style={styles.noSupabaseText}>
            Dua Kardeşliği için Supabase bağlantısı gereklidir.
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Dualar yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🤲</Text>
              <Text style={styles.emptyTitle}>Henüz dua paylaşılmadı</Text>
              <Text style={styles.emptySubtitle}>İlk duayı sen paylaş ve kardeşlerinle birlikte amin de!</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowCreate(true)}>
                <Text style={styles.emptyBtnText}>Dua Paylaş</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <DuaPostCard
              post={item}
              onAmin={handleAmin}
              onComment={(post) => { setSelectedPost(post); setShowComments(true); }}
            />
          )}
        />
      )}

      {/* Create Modal */}
      <Modal visible={showCreate} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowCreate(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.createModal, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.createModalHeader}>
              <TouchableOpacity onPress={() => setShowCreate(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
              <Text style={styles.createModalTitle}>Dua Paylaş</Text>
              <TouchableOpacity
                style={[styles.shareBtn, (!newDua.trim() || submitting) && styles.shareBtnDisabled]}
                onPress={handleSubmitDua}
                disabled={!newDua.trim() || submitting}
              >
                {submitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.shareBtnText}>Paylaş</Text>}
              </TouchableOpacity>
            </View>

            <View style={styles.createForm}>
              <Text style={styles.formLabel}>Duanız</Text>
              <TextInput
                style={styles.duaInput}
                placeholder="Duanızı buraya yazın... Allah'ın rahmetini, şifayı, bereket dilekleri..."
                placeholderTextColor={Colors.textMuted}
                value={newDua}
                onChangeText={setNewDua}
                multiline
                textAlignVertical="top"
              />
              <Text style={styles.charCount}>{newDua.length}/500</Text>

              <View style={styles.anonRow}>
                <View>
                  <Text style={styles.anonLabel}>Anonim Paylaş</Text>
                  <Text style={styles.anonSub}>Adınız gizlenir</Text>
                </View>
                <Switch
                  value={isAnonymous}
                  onValueChange={setIsAnonymous}
                  trackColor={{ false: Colors.border, true: Colors.primary }}
                  thumbColor="#fff"
                />
              </View>

              {!isAnonymous && (
                <>
                  <Text style={[styles.formLabel, { marginTop: 16 }]}>Adınız</Text>
                  <TextInput
                    style={styles.nameInput}
                    placeholder="Adınızı girin"
                    placeholderTextColor={Colors.textMuted}
                    value={authorName}
                    onChangeText={setAuthorName}
                  />
                </>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <CommentModal
        post={selectedPost}
        visible={showComments}
        onClose={() => { setShowComments(false); setSelectedPost(null); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: Colors.text },
  headerSubtitle: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  noSupabaseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 8,
    backgroundColor: Colors.amber50,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.goldLight,
  },
  noSupabaseText: { flex: 1, fontSize: 12, color: Colors.goldDark, lineHeight: 18 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textMuted, fontSize: 14 },
  listContent: { padding: 20, gap: 14 },
  postCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.green50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarAnon: { backgroundColor: Colors.amber50 },
  avatarText: { fontSize: 16, fontWeight: '700' },
  postMeta: {},
  authorName: { fontSize: 14, fontWeight: '700', color: Colors.text },
  postTime: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  postContent: { fontSize: 14, color: Colors.text, lineHeight: 22, marginBottom: 14 },
  postActions: { flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: Colors.divider, paddingTop: 10 },
  aminBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.green50, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  aminBtnIcon: { fontSize: 14 },
  aminCount: { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  commentBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6 },
  commentBtnText: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },
  emptyState: { alignItems: 'center', padding: 40, gap: 10 },
  emptyIcon: { fontSize: 50 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  emptySubtitle: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  createModal: { flex: 1, backgroundColor: Colors.background },
  createModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border },
  createModalTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  shareBtn: { backgroundColor: Colors.primary, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8 },
  shareBtnDisabled: { backgroundColor: Colors.textMuted },
  shareBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  createForm: { padding: 20 },
  formLabel: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 8 },
  duaInput: { backgroundColor: Colors.card, borderRadius: 14, padding: 14, minHeight: 140, fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border, lineHeight: 22 },
  charCount: { textAlign: 'right', fontSize: 11, color: Colors.textMuted, marginTop: 4 },
  anonRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.card, borderRadius: 14, padding: 14, marginTop: 14, borderWidth: 1, borderColor: Colors.border },
  anonLabel: { fontSize: 14, fontWeight: '600', color: Colors.text },
  anonSub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  nameInput: { backgroundColor: Colors.card, borderRadius: 14, padding: 14, fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border },
  modalContainer: { flex: 1, backgroundColor: Colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  modalPostContent: { margin: 16, backgroundColor: Colors.green50, borderRadius: 12, padding: 14 },
  modalPostText: { fontSize: 13, color: Colors.text, lineHeight: 20 },
  commentItem: { flexDirection: 'row', gap: 10 },
  commentAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.green100, alignItems: 'center', justifyContent: 'center' },
  commentAvatarText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  commentBubble: { flex: 1, backgroundColor: Colors.card, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: Colors.border },
  commentAuthor: { fontSize: 12, fontWeight: '700', color: Colors.text, marginBottom: 3 },
  commentContent: { fontSize: 13, color: Colors.text, lineHeight: 18 },
  commentInputArea: { padding: 16, borderTopWidth: 1, borderTopColor: Colors.border, gap: 8 },
  commentNameInput: { backgroundColor: Colors.card, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text, borderWidth: 1, borderColor: Colors.border },
  commentInputRow: { flexDirection: 'row', gap: 8 },
  commentInput: { flex: 1, backgroundColor: Colors.card, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text, borderWidth: 1, borderColor: Colors.border, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { backgroundColor: Colors.textMuted },
  emptyComments: { alignItems: 'center', padding: 30 },
  emptyCommentsText: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
});
