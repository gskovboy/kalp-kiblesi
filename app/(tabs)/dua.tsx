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
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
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
import { incrementAminTotal } from '@/lib/spiritualStats';

const DUA_CATEGORIES = [
  { key: 'genel', label: 'Genel', icon: '🤲', color: '#1B6B4A' },
  { key: 'sifa', label: 'Şifa', icon: '💚', color: '#2D9B6A' },
  { key: 'bereket', label: 'Bereket', icon: '✨', color: '#C9A84C' },
  { key: 'hidayet', label: 'Hidayet', icon: '🌟', color: '#F0A030' },
  { key: 'sabir', label: 'Sabır', icon: '🌊', color: '#3A7BD5' },
  { key: 'aile', label: 'Aile', icon: '❤️', color: '#E05C8A' },
  { key: 'sukur', label: 'Şükür', icon: '🙏', color: '#8B5CF6' },
];

function DuaPostCard({
  post,
  onAmin,
  onComment,
  C,
}: {
  post: DuaPost;
  onAmin: (id: string) => void;
  onComment: (post: DuaPost) => void;
  C: ReturnType<typeof useTheme>['C'];
}) {
  const initials = post.is_anonymous ? '🤲' : post.author_name.slice(0, 2).toUpperCase();
  const displayName = post.is_anonymous ? 'Anonim Kardeş' : post.author_name;
  const category = DUA_CATEGORIES.find((c) => c.key === (post as DuaPost & { category?: string }).category);

  return (
    <View style={[styles.postCard, { backgroundColor: C.card, borderColor: C.border }]}>
      <View style={styles.postHeader}>
        <View style={[styles.avatar, { backgroundColor: post.is_anonymous ? C.amber50 : C.green50 }]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.postMeta}>
          <Text style={[styles.authorName, { color: C.text }]}>{displayName}</Text>
          <Text style={[styles.postTime, { color: C.textMuted }]}>{formatRelativeTime(post.created_at)}</Text>
        </View>
        {category && (
          <View style={[styles.categoryBadge, { backgroundColor: category.color + '18', borderColor: category.color + '40' }]}>
            <Text style={styles.categoryBadgeIcon}>{category.icon}</Text>
            <Text style={[styles.categoryBadgeText, { color: category.color }]}>{category.label}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.postContent, { color: C.text }]}>{post.content}</Text>
      <View style={[styles.postActions, { borderTopColor: C.divider }]}>
        <TouchableOpacity style={[styles.aminBtn, { backgroundColor: C.green50 }]} onPress={() => onAmin(post.id)}>
          <Text style={styles.aminBtnIcon}>🤲</Text>
          <Text style={[styles.aminCount, { color: C.primary }]}>Amin ({post.amin_count})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.commentBtn} onPress={() => onComment(post)}>
          <Ionicons name="chatbubble-outline" size={16} color={C.textMuted} />
          <Text style={[styles.commentBtnText, { color: C.textMuted }]}>Yorum</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function CommentModal({
  post,
  visible,
  onClose,
  C,
}: {
  post: DuaPost | null;
  visible: boolean;
  onClose: () => void;
  C: ReturnType<typeof useTheme>['C'];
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
        <View style={[styles.modalContainer, { backgroundColor: C.background, paddingBottom: insets.bottom }]}>
          <View style={[styles.modalHeader, { borderBottomColor: C.border }]}>
            <Text style={[styles.modalTitle, { color: C.text }]}>Yorumlar</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={C.text} />
            </TouchableOpacity>
          </View>
          {post && (
            <View style={[styles.modalPostContent, { backgroundColor: C.green50 }]}>
              <Text style={[styles.modalPostText, { color: C.text }]} numberOfLines={3}>{post.content}</Text>
            </View>
          )}
          {loading ? (
            <ActivityIndicator color={C.primary} style={{ marginTop: 20 }} />
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(c) => c.id}
              contentContainerStyle={{ padding: 16, gap: 12 }}
              ListEmptyComponent={
                <View style={styles.emptyComments}>
                  <Text style={[styles.emptyCommentsText, { color: C.textMuted }]}>Henüz yorum yok. İlk yorumu sen yap!</Text>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <View style={[styles.commentAvatar, { backgroundColor: C.green100 }]}>
                    <Text style={[styles.commentAvatarText, { color: C.primary }]}>{item.author_name.slice(0, 2).toUpperCase()}</Text>
                  </View>
                  <View style={[styles.commentBubble, { backgroundColor: C.card, borderColor: C.border }]}>
                    <Text style={[styles.commentAuthor, { color: C.text }]}>{item.author_name}</Text>
                    <Text style={[styles.commentContent, { color: C.text }]}>{item.content}</Text>
                  </View>
                </View>
              )}
            />
          )}
          <View style={[styles.commentInputArea, { borderTopColor: C.border }]}>
            <TextInput
              style={[styles.commentNameInput, { backgroundColor: C.card, color: C.text, borderColor: C.border }]}
              placeholder="Adınız"
              value={authorName}
              onChangeText={setAuthorName}
              placeholderTextColor={C.textMuted}
            />
            <View style={styles.commentInputRow}>
              <TextInput
                style={[styles.commentInput, { backgroundColor: C.card, color: C.text, borderColor: C.border }]}
                placeholder="Yorumunuzu yazın..."
                value={newComment}
                onChangeText={setNewComment}
                multiline
                placeholderTextColor={C.textMuted}
              />
              <TouchableOpacity
                style={[styles.sendBtn, { backgroundColor: C.primary }, (!newComment.trim() || !authorName.trim()) && { backgroundColor: C.textMuted }]}
                onPress={handleSubmit}
                disabled={submitting || !newComment.trim() || !authorName.trim()}
              >
                {submitting ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="send" size={18} color="#fff" />}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function CreateDuaModal({
  visible,
  onClose,
  onSubmit,
  C,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: { content: string; author_name: string; is_anonymous: boolean; category: string }) => Promise<void>;
  C: ReturnType<typeof useTheme>['C'];
}) {
  const insets = useSafeAreaInsets();
  const [newDua, setNewDua] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('genel');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!newDua.trim()) { Alert.alert('Hata', 'Lütfen duanızı yazın.'); return; }
    if (!isAnonymous && !authorName.trim()) { Alert.alert('Hata', 'Lütfen adınızı girin ya da anonim olarak paylaşın.'); return; }
    try {
      setSubmitting(true);
      await onSubmit({
        content: newDua.trim(),
        author_name: isAnonymous ? 'Anonim' : authorName.trim(),
        is_anonymous: isAnonymous,
        category: selectedCategory,
      });
      setNewDua('');
      setAuthorName('');
      setSelectedCategory('genel');
      onClose();
    } catch {
      Alert.alert('Hata', 'Dua paylaşılamadı. Supabase bağlantısını kontrol edin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.createModal, { backgroundColor: C.background, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.createModalHeader, { borderBottomColor: C.border }]}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={C.text} />
            </TouchableOpacity>
            <Text style={[styles.createModalTitle, { color: C.text }]}>Dua İsteği Oluştur</Text>
            <TouchableOpacity
              style={[styles.shareBtn, { backgroundColor: C.primary }, (!newDua.trim() || submitting) && { backgroundColor: C.textMuted }]}
              onPress={handleSubmit}
              disabled={!newDua.trim() || submitting}
            >
              {submitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.shareBtnText}>Paylaş</Text>}
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.createForm}>
              {/* Category Selector */}
              <Text style={[styles.formLabel, { color: C.text }]}>Kategori</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesRow}>
                {DUA_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      style={[
                        styles.categoryChip,
                        { borderColor: cat.color + '40', backgroundColor: C.card },
                        isSelected && { backgroundColor: cat.color, borderColor: cat.color },
                      ]}
                      onPress={() => setSelectedCategory(cat.key)}
                    >
                      <Text style={styles.categoryChipIcon}>{cat.icon}</Text>
                      <Text style={[styles.categoryChipText, { color: isSelected ? '#fff' : cat.color }]}>
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Dua Input */}
              <Text style={[styles.formLabel, { color: C.text, marginTop: 16 }]}>Duanız</Text>
              <TextInput
                style={[styles.duaInput, { backgroundColor: C.card, color: C.text, borderColor: C.border }]}
                placeholder="Duanızı buraya yazın... Allah'ın rahmetini, şifayı, bereket dilekleri..."
                placeholderTextColor={C.textMuted}
                value={newDua}
                onChangeText={setNewDua}
                multiline
                textAlignVertical="top"
                maxLength={500}
              />
              <Text style={[styles.charCount, { color: C.textMuted }]}>{newDua.length}/500</Text>

              {/* Anonymous Toggle */}
              <View style={[styles.anonRow, { backgroundColor: C.card, borderColor: C.border }]}>
                <View style={styles.anonLeft}>
                  <Text style={[styles.anonLabel, { color: C.text }]}>Anonim Paylaş</Text>
                  <Text style={[styles.anonSub, { color: C.textMuted }]}>Adınız gizlenir</Text>
                </View>
                <Switch
                  value={isAnonymous}
                  onValueChange={setIsAnonymous}
                  trackColor={{ false: C.border, true: C.primary }}
                  thumbColor="#fff"
                />
              </View>

              {/* Name Input */}
              {!isAnonymous && (
                <>
                  <Text style={[styles.formLabel, { color: C.text, marginTop: 16 }]}>Adınız</Text>
                  <TextInput
                    style={[styles.nameInput, { backgroundColor: C.card, color: C.text, borderColor: C.border }]}
                    placeholder="Adınızı girin"
                    placeholderTextColor={C.textMuted}
                    value={authorName}
                    onChangeText={setAuthorName}
                  />
                </>
              )}

              {/* Info note */}
              <View style={[styles.infoNote, { backgroundColor: C.primaryBg, borderColor: C.primary + '30' }]}>
                <Ionicons name="information-circle-outline" size={16} color={C.primary} />
                <Text style={[styles.infoNoteText, { color: C.primary }]}>
                  Paylaştığınız dua tüm kardeşlerinizle paylaşılır. Herkes sizin için amin diyebilir.
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function DuaScreen() {
  const insets = useSafeAreaInsets();
  const { C } = useTheme();
  const [posts, setPosts] = useState<DuaPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    incrementAminTotal();
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, amin_count: p.amin_count + 1 } : p)));
    try {
      await incrementAminCount(postId);
    } catch {
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, amin_count: p.amin_count - 1 } : p)));
    }
  };

  const handleSubmitDua = async (data: { content: string; author_name: string; is_anonymous: boolean; category: string }) => {
    const post = await createDuaPost({
      content: data.content,
      author_name: data.author_name,
      is_anonymous: data.is_anonymous,
    });
    setPosts((prev) => [post, ...prev]);
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: C.text }]}>Dua Kardeşliği</Text>
          <Text style={[styles.headerSubtitle, { color: C.textMuted }]}>Dualarınızı toplulukla paylaşın</Text>
        </View>
      </View>

      {!isSupabaseConfigured && (
        <View style={[styles.noSupabaseBanner, { backgroundColor: C.amber50, borderColor: C.goldLight }]}>
          <Ionicons name="cloud-offline-outline" size={20} color={C.warning} />
          <Text style={[styles.noSupabaseText, { color: C.goldDark }]}>
            Dua Kardeşliği için Supabase bağlantısı gereklidir.
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={[styles.loadingText, { color: C.textMuted }]}>Dualar yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🤲</Text>
              <Text style={[styles.emptyTitle, { color: C.text }]}>Henüz dua paylaşılmadı</Text>
              <Text style={[styles.emptySubtitle, { color: C.textMuted }]}>İlk duayı sen paylaş ve kardeşlerinle birlikte amin de!</Text>
              <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: C.primary }]} onPress={() => setShowCreate(true)}>
                <Text style={styles.emptyBtnText}>Dua Paylaş</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <DuaPostCard
              post={item}
              onAmin={handleAmin}
              onComment={(post) => { setSelectedPost(post); setShowComments(true); }}
              C={C}
            />
          )}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: C.primary, ...Shadow.lg }]}
        onPress={() => setShowCreate(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <CreateDuaModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={handleSubmitDua}
        C={C}
      />

      <CommentModal
        post={selectedPost}
        visible={showComments}
        onClose={() => { setShowComments(false); setSelectedPost(null); }}
        C={C}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  headerSubtitle: { fontSize: 13, marginTop: 2 },
  noSupabaseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 8,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
  },
  noSupabaseText: { flex: 1, fontSize: 12, lineHeight: 18 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14 },
  listContent: { padding: 20, gap: 14, paddingBottom: 100 },
  postCard: {
    borderRadius: 16,
    padding: 16,
    ...Shadow.sm,
    borderWidth: 1,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700' },
  postMeta: { flex: 1 },
  authorName: { fontSize: 14, fontWeight: '700' },
  postTime: { fontSize: 11, marginTop: 1 },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
  },
  categoryBadgeIcon: { fontSize: 11 },
  categoryBadgeText: { fontSize: 11, fontWeight: '600' },
  postContent: { fontSize: 14, lineHeight: 22, marginBottom: 14 },
  postActions: { flexDirection: 'row', gap: 12, borderTopWidth: 1, paddingTop: 10 },
  aminBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  aminBtnIcon: { fontSize: 14 },
  aminCount: { fontSize: 13, fontWeight: '600' },
  commentBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6 },
  commentBtnText: { fontSize: 13, fontWeight: '500' },
  emptyState: { alignItems: 'center', padding: 40, gap: 10 },
  emptyIcon: { fontSize: 50 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Create Modal
  createModal: { flex: 1 },
  createModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1 },
  createModalTitle: { fontSize: 18, fontWeight: '700' },
  shareBtn: { borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8 },
  shareBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  createForm: { padding: 20 },
  formLabel: { fontSize: 14, fontWeight: '600', marginBottom: 10 },
  categoriesRow: { gap: 8, paddingRight: 4 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1.5 },
  categoryChipIcon: { fontSize: 14 },
  categoryChipText: { fontSize: 13, fontWeight: '600' },
  duaInput: { borderRadius: 14, padding: 14, minHeight: 140, fontSize: 15, lineHeight: 22, borderWidth: 1 },
  charCount: { textAlign: 'right', fontSize: 11, marginTop: 4 },
  anonRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 14, padding: 14, marginTop: 14, borderWidth: 1 },
  anonLeft: {},
  anonLabel: { fontSize: 14, fontWeight: '600' },
  anonSub: { fontSize: 12, marginTop: 2 },
  nameInput: { borderRadius: 14, padding: 14, fontSize: 15, borderWidth: 1 },
  infoNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 12, padding: 12, marginTop: 14, borderWidth: 1 },
  infoNoteText: { flex: 1, fontSize: 12, lineHeight: 18 },
  // Comment Modal
  modalContainer: { flex: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalPostContent: { margin: 16, borderRadius: 12, padding: 14 },
  modalPostText: { fontSize: 13, lineHeight: 20 },
  commentItem: { flexDirection: 'row', gap: 10 },
  commentAvatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  commentAvatarText: { fontSize: 12, fontWeight: '700' },
  commentBubble: { flex: 1, borderRadius: 12, padding: 10, borderWidth: 1 },
  commentAuthor: { fontSize: 12, fontWeight: '700', marginBottom: 3 },
  commentContent: { fontSize: 13, lineHeight: 18 },
  commentInputArea: { padding: 16, borderTopWidth: 1, gap: 8 },
  commentNameInput: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1 },
  commentInputRow: { flexDirection: 'row', gap: 8 },
  commentInput: { flex: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  emptyComments: { alignItems: 'center', padding: 30 },
  emptyCommentsText: { fontSize: 13, textAlign: 'center' },
});
