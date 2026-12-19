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
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getCurrentAuthUser, AuthUserSummary } from '@/lib/account';
import { validateDuaText } from '@/lib/profanityFilter';
import {
  DuaPost,
  fetchDuaPosts,
  createDuaPost,
  incrementAminCount,
  subscribeToDuaPosts,
  formatRelativeTime,
  getDuaRetentionCutoffIso,
  fetchDuaComments,
  createDuaComment,
  deleteDuaPost,
  deleteDuaComment,
  DuaComment,
  BlockedAuthor,
  REPORT_REASONS,
  getBlockedAuthors,
  blockAuthor,
  isAuthorBlocked,
  getHiddenPostIds,
  hidePostId,
  getHiddenCommentIds,
  reportDuaContent,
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
  onMore,
  C,
}: {
  post: DuaPost;
  onAmin: (id: string) => void;
  onComment: (post: DuaPost) => void;
  onMore: (post: DuaPost) => void;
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
        <TouchableOpacity
          style={styles.moreBtn}
          onPress={() => onMore(post)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Şikâyet ve engelleme seçenekleri"
        >
          <Ionicons name="ellipsis-horizontal" size={18} color={C.textMuted} />
        </TouchableOpacity>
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
  blockedAuthors,
  hiddenCommentIds,
  onBlockAuthor,
  onHideComment,
  authUser,
  defaultAuthorName,
  onNavigateLogin,
  onNavigateSignup,
  C,
}: {
  post: DuaPost | null;
  visible: boolean;
  onClose: () => void;
  blockedAuthors: BlockedAuthor[];
  hiddenCommentIds: string[];
  onBlockAuthor: (authorName: string) => Promise<void>;
  onHideComment: (commentId: string) => void;
  authUser: AuthUserSummary | null;
  defaultAuthorName: string;
  onNavigateLogin: () => void;
  onNavigateSignup: () => void;
  C: ReturnType<typeof useTheme>['C'];
}) {
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<DuaComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reportingComment, setReportingComment] = useState<DuaComment | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);

  useEffect(() => {
    if (visible && defaultAuthorName) {
      setAuthorName((prev) => (prev.trim() ? prev : defaultAuthorName));
    }
  }, [visible, defaultAuthorName]);

  useEffect(() => {
    if (post && visible) {
      setReportingComment(null);
      setLoading(true);
      fetchDuaComments(post.id)
        .then(setComments)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [post, visible]);

  const visibleComments = comments.filter(
    (c) => !hiddenCommentIds.includes(c.id) && !isAuthorBlocked(c.author_name, blockedAuthors)
  );

  const handleCommentMore = (comment: DuaComment) => {
    const isOwnComment = !!(authUser && comment.user_id && comment.user_id === authUser.id);
    if (isOwnComment) {
      Alert.alert(
        'Yorumu Sil',
        'Bu yorumu kalıcı olarak silmek istiyor musunuz?',
        [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: 'Sil',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteDuaComment(comment.id);
                setComments((prev) => prev.filter((c) => c.id !== comment.id));
              } catch (err) {
                const msg = err instanceof Error ? err.message : 'Yorum silinemedi.';
                Alert.alert('Hata', msg);
              }
            },
          },
        ]
      );
      return;
    }

    Alert.alert(
      'Yorum Seçenekleri',
      `${comment.author_name} kullanıcısının yorumu için işlem seçin:`,
      [
        {
          text: 'Yorumu Şikâyet Et',
          onPress: () => {
            setReportReason(REPORT_REASONS[0]);
            setReportingComment(comment);
          },
        },
        {
          text: 'Kullanıcıyı Engelle',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Kullanıcıyı Engelle',
              `${comment.author_name} engellensin mi? Paylaşımları ve yorumları artık görünmeyecek.`,
              [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Engelle',
                  style: 'destructive',
                  onPress: () => onBlockAuthor(comment.author_name),
                },
              ]
            );
          },
        },
        { text: 'İptal', style: 'cancel' },
      ]
    );
  };

  const handleSubmitCommentReport = async () => {
    if (!reportingComment) return;
    await reportDuaContent({
      commentId: reportingComment.id,
      reason: reportReason,
    });
    onHideComment(reportingComment.id);
    setReportingComment(null);
    Alert.alert('Teşekkürler', 'Şikâyetiniz alındı ve yorum gizlendi.');
  };

  const handleSubmit = async () => {
    if (!authUser) {
      Alert.alert(
        'Üyelik Gerekli',
        'Yorum paylaşabilmek için üye girişi yapmanız gerekmektedir.',
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Üye Ol', onPress: onNavigateSignup },
          { text: 'Giriş Yap', onPress: onNavigateLogin },
        ]
      );
      return;
    }
    if (!post || !newComment.trim() || !authorName.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen adınızı ve yorumunuzu girin.');
      return;
    }
    const moderation = validateDuaText(newComment, authorName);
    if (moderation.hasProfanity) {
      Alert.alert('Uygunsuz İçerik', moderation.reason);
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
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Yorum gönderilemedi.';
      Alert.alert('Hata', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const topInset = Platform.OS === 'android' ? Math.max(insets.top, StatusBar.currentHeight ?? 0) : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.modalContainer, { backgroundColor: C.background, paddingTop: topInset, paddingBottom: insets.bottom }]}>
          <View style={[styles.modalHeader, { borderBottomColor: C.border }]}>
            <Text style={[styles.modalTitle, { color: C.text }]}>Yorumlar</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={24} color={C.text} />
            </TouchableOpacity>
          </View>
          {post && (
            <View style={[styles.modalPostContent, { backgroundColor: C.green50 }]}>
              <Text style={[styles.modalPostText, { color: C.text }]} numberOfLines={3}>{post.content}</Text>
            </View>
          )}
          {reportingComment && (
            <View style={[styles.inlineReportBox, { backgroundColor: C.card, borderColor: C.border }]}>
              <Text style={[styles.inlineReportTitle, { color: C.text }]}>
                Yorumu Şikâyet Et ({reportingComment.author_name})
              </Text>
              <View style={styles.reasonWrap}>
                {REPORT_REASONS.map((reason) => {
                  const active = reportReason === reason;
                  return (
                    <TouchableOpacity
                      key={reason}
                      style={[
                        styles.reasonChip,
                        { borderColor: active ? C.primary : C.border, backgroundColor: active ? C.green50 : C.background },
                      ]}
                      onPress={() => setReportReason(reason)}
                    >
                      <Text style={[styles.reasonChipText, { color: active ? C.primary : C.text }]}>
                        {reason}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={styles.inlineReportActions}>
                <TouchableOpacity onPress={() => setReportingComment(null)} style={styles.inlineCancelBtn}>
                  <Text style={{ color: C.textMuted, fontWeight: '600', fontSize: 13 }}>Vazgeç</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSubmitCommentReport}
                  style={[styles.inlineSubmitBtn, { backgroundColor: C.error }]}
                >
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Şikâyet Et</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {loading ? (
            <ActivityIndicator color={C.primary} style={{ marginTop: 20 }} />
          ) : (
            <FlatList
              data={visibleComments}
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
                    <View style={styles.commentBubbleHeader}>
                      <Text style={[styles.commentAuthor, { color: C.text }]}>{item.author_name}</Text>
                      <TouchableOpacity
                        onPress={() => handleCommentMore(item)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Ionicons name="flag-outline" size={14} color={C.textMuted} />
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.commentContent, { color: C.text }]}>{item.content}</Text>
                  </View>
                </View>
              )}
            />
          )}
          {authUser ? (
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
          ) : (
            <View style={[styles.commentAuthGate, { borderTopColor: C.border, backgroundColor: C.card }]}>
              <View style={styles.commentAuthTextRow}>
                <Ionicons name="lock-closed-outline" size={18} color={C.primary} />
                <Text style={[styles.commentAuthText, { color: C.text }]}>
                  Yorum yazabilmek için üye girişi yapmanız gerekmektedir.
                </Text>
              </View>
              <View style={styles.commentAuthBtns}>
                <TouchableOpacity
                  style={[styles.authBannerBtnOutline, { borderColor: C.primary }]}
                  onPress={onNavigateSignup}
                >
                  <Text style={[styles.authBannerBtnOutlineText, { color: C.primary }]}>Üye Ol</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.authBannerBtnPrimary, { backgroundColor: C.primary }]}
                  onPress={onNavigateLogin}
                >
                  <Text style={styles.authBannerBtnPrimaryText}>Giriş Yap</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function CreateDuaModal({
  visible,
  onClose,
  onSubmit,
  defaultAuthorName,
  C,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: { content: string; author_name: string; is_anonymous: boolean; category: string }) => Promise<void>;
  defaultAuthorName: string;
  C: ReturnType<typeof useTheme>['C'];
}) {
  const insets = useSafeAreaInsets();
  const [newDua, setNewDua] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('genel');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible && defaultAuthorName) {
      setAuthorName((prev) => (prev.trim() ? prev : defaultAuthorName));
    }
  }, [visible, defaultAuthorName]);

  const handleSubmit = async () => {
    if (!newDua.trim()) { Alert.alert('Hata', 'Lütfen duanızı yazın.'); return; }
    if (!isAnonymous && !authorName.trim()) { Alert.alert('Hata', 'Lütfen adınızı girin ya da anonim olarak paylaşın.'); return; }
    const moderation = validateDuaText(newDua, isAnonymous ? undefined : authorName);
    if (moderation.hasProfanity) {
      Alert.alert('Uygunsuz İçerik', moderation.reason);
      return;
    }
    try {
      setSubmitting(true);
      await onSubmit({
        content: newDua.trim(),
        author_name: isAnonymous ? 'Anonim' : authorName.trim(),
        is_anonymous: isAnonymous,
        category: selectedCategory,
      });
      setNewDua('');
      setAuthorName(defaultAuthorName);
      setSelectedCategory('genel');
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Dua paylaşılamadı. Supabase bağlantısını kontrol edin.';
      Alert.alert('Hata', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const topInset = Platform.OS === 'android' ? Math.max(insets.top, StatusBar.currentHeight ?? 0) : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.createModal, { backgroundColor: C.background, paddingTop: topInset, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.createModalHeader, { borderBottomColor: C.border }]}>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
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
                  Paylaştığınız dua toplulukla paylaşılır. Saygı kurallarına aykırı, hakaret veya reklam içeren paylaşımlar şikâyet üzerine kaldırılır.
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
  const router = useRouter();
  const { C } = useTheme();
  const [posts, setPosts] = useState<DuaPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedPost, setSelectedPost] = useState<DuaPost | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [defaultAuthorName, setDefaultAuthorName] = useState('');
  const [blockedAuthors, setBlockedAuthors] = useState<BlockedAuthor[]>([]);
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);
  const [hiddenCommentIds, setHiddenCommentIds] = useState<string[]>([]);
  const [menuPost, setMenuPost] = useState<DuaPost | null>(null);
  const [reportPost, setReportPost] = useState<DuaPost | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadAuthState = useCallback(async () => {
    const user = await getCurrentAuthUser();
    setAuthUser(user);

    let preferredName = '';
    if (user && isSupabaseConfigured) {
      try {
        const { data } = await supabase.auth.getSession();
        const metaName = data.session?.user?.user_metadata?.full_name;
        if (typeof metaName === 'string' && metaName.trim()) {
          preferredName = metaName.trim();
        }
      } catch {
        // Ignore session metadata errors
      }
    }

    if (!preferredName) {
      try {
        const raw = await AsyncStorage.getItem('@nuryolu_profile');
        if (raw) {
          const parsed = JSON.parse(raw);
          const full = [parsed?.firstName, parsed?.lastName].filter(Boolean).join(' ').trim();
          if (full) preferredName = full;
        }
      } catch {
        // Ignore local profile read errors
      }
    }

    if (preferredName) {
      setDefaultAuthorName(preferredName);
    }
  }, []);

  const loadModerationState = useCallback(async () => {
    const [blocked, hiddenPosts, hiddenComments] = await Promise.all([
      getBlockedAuthors(),
      getHiddenPostIds(),
      getHiddenCommentIds(),
    ]);
    setBlockedAuthors(blocked);
    setHiddenPostIds(hiddenPosts);
    setHiddenCommentIds(hiddenComments);
  }, []);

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

  useFocusEffect(
    useCallback(() => {
      loadAuthState();
      loadModerationState();
    }, [loadAuthState, loadModerationState])
  );

  useEffect(() => {
    loadAuthState();
    loadModerationState();
    loadPosts();
    const { data: authListener } = isSupabaseConfigured
      ? supabase.auth.onAuthStateChange(() => {
          loadAuthState();
        })
      : { data: { subscription: null } };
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
    return () => {
      unsub();
      authListener?.subscription?.unsubscribe();
    };
  }, [loadAuthState, loadPosts, loadModerationState]);

  const promptAuthRequired = useCallback(() => {
    Alert.alert(
      'Üyelik Gerekli',
      'Dua Kardeşliği bölümünde paylaşım yapabilmek için üye girişi yapmanız gerekmektedir.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Üye Ol', onPress: () => router.push('/(auth)/signup') },
        { text: 'Giriş Yap', onPress: () => router.push('/(auth)/login') },
      ]
    );
  }, [router]);

  const handleOpenCreate = useCallback(() => {
    if (!authUser) {
      promptAuthRequired();
      return;
    }
    setShowCreate(true);
  }, [authUser, promptAuthRequired]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadPosts(), loadModerationState()]);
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
      category: data.category,
    });
    setPosts((prev) => [post, ...prev]);
  };

  const handleBlockAuthor = async (authorName: string) => {
    const next = await blockAuthor(authorName);
    setBlockedAuthors(next);
    Alert.alert(
      'Kullanıcı Engellendi',
      `${authorName} engellendi. Bu kullanıcının paylaşımları ve yorumları artık gösterilmeyecek.`
    );
  };

  const handleHideAnonymousPost = async (post: DuaPost) => {
    const next = await hidePostId(post.id);
    setHiddenPostIds(next);
    setMenuPost(null);
    Alert.alert('Paylaşım Gizlendi', 'Bu anonim paylaşım akışınızdan gizlendi.');
  };

  const handleDeleteOwnPost = (post: DuaPost) => {
    setMenuPost(null);
    Alert.alert(
      'Paylaşımı Sil',
      'Bu dua paylaşımını kalıcı olarak silmek istiyor musunuz?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDuaPost(post.id);
              setPosts((prev) => prev.filter((p) => p.id !== post.id));
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Paylaşım silinemedi.';
              Alert.alert('Hata', msg);
            }
          },
        },
      ]
    );
  };

  const handleOpenReport = (post: DuaPost) => {
    setMenuPost(null);
    setReportReason(REPORT_REASONS[0]);
    setReportDetails('');
    setReportPost(post);
  };

  const handleSubmitReport = async () => {
    if (!reportPost) return;
    try {
      setSubmittingReport(true);
      await reportDuaContent({
        postId: reportPost.id,
        reason: reportReason,
        details: reportDetails,
      });
      setHiddenPostIds((prev) => (prev.includes(reportPost.id) ? prev : [...prev, reportPost.id]));
      setReportPost(null);
      Alert.alert('Teşekkürler', 'Şikâyetiniz alındı ve paylaşım akışınızdan gizlendi.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const retentionCutoffIso = getDuaRetentionCutoffIso();
  const visiblePosts = posts.filter(
    (p) =>
      p.created_at >= retentionCutoffIso &&
      !hiddenPostIds.includes(p.id) &&
      (p.is_anonymous || !isAuthorBlocked(p.author_name, blockedAuthors))
  );

  return (
    <View style={[styles.container, { backgroundColor: C.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: C.text }]}>Dua Kardeşliği</Text>
          <Text style={[styles.headerSubtitle, { color: C.textMuted }]}>
            Dualarınızı toplulukla paylaşın · Mesajlar en fazla 3 ay saklanır
          </Text>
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

      {isSupabaseConfigured && !authUser && (
        <View style={[styles.authBanner, { backgroundColor: C.card, borderColor: C.border }]}>
          <View style={styles.authBannerInfo}>
            <Ionicons name="lock-closed-outline" size={18} color={C.primary} />
            <Text style={[styles.authBannerText, { color: C.text }]}>
              Dua paylaşmak ve yorum yapmak için üye girişi yapmalısınız.
            </Text>
          </View>
          <View style={styles.authBannerActions}>
            <TouchableOpacity
              style={[styles.authBannerBtnOutline, { borderColor: C.primary }]}
              onPress={() => router.push('/(auth)/signup')}
            >
              <Text style={[styles.authBannerBtnOutlineText, { color: C.primary }]}>Üye Ol</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.authBannerBtnPrimary, { backgroundColor: C.primary }]}
              onPress={() => router.push('/(auth)/login')}
            >
              <Text style={styles.authBannerBtnPrimaryText}>Giriş Yap</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={[styles.loadingText, { color: C.textMuted }]}>Dualar yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={visiblePosts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🤲</Text>
              <Text style={[styles.emptyTitle, { color: C.text }]}>Henüz dua paylaşılmadı</Text>
              <Text style={[styles.emptySubtitle, { color: C.textMuted }]}>İlk duayı sen paylaş ve kardeşlerinle birlikte amin de!</Text>
              <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: C.primary }]} onPress={handleOpenCreate}>
                <Text style={styles.emptyBtnText}>Dua Paylaş</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <DuaPostCard
              post={item}
              onAmin={handleAmin}
              onComment={(post) => { setSelectedPost(post); setShowComments(true); }}
              onMore={(post) => setMenuPost(post)}
              C={C}
            />
          )}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: C.primary, ...Shadow.lg }]}
        onPress={handleOpenCreate}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <CreateDuaModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={handleSubmitDua}
        defaultAuthorName={defaultAuthorName}
        C={C}
      />

      <CommentModal
        post={selectedPost}
        visible={showComments}
        onClose={() => { setShowComments(false); setSelectedPost(null); }}
        blockedAuthors={blockedAuthors}
        hiddenCommentIds={hiddenCommentIds}
        onBlockAuthor={handleBlockAuthor}
        onHideComment={(commentId) => setHiddenCommentIds((prev) => [...prev, commentId])}
        authUser={authUser}
        defaultAuthorName={defaultAuthorName}
        onNavigateLogin={() => {
          setShowComments(false);
          router.push('/(auth)/login');
        }}
        onNavigateSignup={() => {
          setShowComments(false);
          router.push('/(auth)/signup');
        }}
        C={C}
      />

      {/* Post Action Sheet Modal */}
      <Modal
        visible={!!menuPost}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuPost(null)}
      >
        <TouchableOpacity
          style={styles.sheetOverlay}
          activeOpacity={1}
          onPress={() => setMenuPost(null)}
        >
          <View style={[styles.sheetCard, { backgroundColor: C.card, paddingBottom: insets.bottom + 16 }]}>
            <Text style={[styles.sheetTitle, { color: C.text }]}>Paylaşım Seçenekleri</Text>
            {menuPost && authUser && menuPost.user_id === authUser.id ? (
              <TouchableOpacity
                style={[styles.sheetAction, { borderColor: C.border }]}
                onPress={() => handleDeleteOwnPost(menuPost)}
              >
                <Ionicons name="trash-outline" size={20} color={C.error} />
                <Text style={[styles.sheetActionText, { color: C.error }]}>Paylaşımı Sil</Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.sheetAction, { borderColor: C.border }]}
                  onPress={() => menuPost && handleOpenReport(menuPost)}
                >
                  <Ionicons name="flag-outline" size={20} color={C.warning} />
                  <Text style={[styles.sheetActionText, { color: C.text }]}>Paylaşımı Şikâyet Et</Text>
                </TouchableOpacity>
                {menuPost && !menuPost.is_anonymous ? (
                  <TouchableOpacity
                    style={[styles.sheetAction, { borderColor: C.border }]}
                    onPress={() => {
                      const target = menuPost;
                      setMenuPost(null);
                      Alert.alert(
                        'Kullanıcıyı Engelle',
                        `${target.author_name} engellensin mi? Paylaşımları ve yorumları artık görünmeyecek.`,
                        [
                          { text: 'Vazgeç', style: 'cancel' },
                          {
                            text: 'Engelle',
                            style: 'destructive',
                            onPress: () => handleBlockAuthor(target.author_name),
                          },
                        ]
                      );
                    }}
                  >
                    <Ionicons name="ban-outline" size={20} color={C.error} />
                    <Text style={[styles.sheetActionText, { color: C.error }]}>
                      {menuPost.author_name} Kullanıcısını Engelle
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.sheetAction, { borderColor: C.border }]}
                    onPress={() => menuPost && handleHideAnonymousPost(menuPost)}
                  >
                    <Ionicons name="eye-off-outline" size={20} color={C.error} />
                    <Text style={[styles.sheetActionText, { color: C.error }]}>Bu Paylaşımı Gizle</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
            <TouchableOpacity
              style={[styles.sheetCancelBtn, { backgroundColor: C.background }]}
              onPress={() => setMenuPost(null)}
            >
              <Text style={[styles.sheetCancelText, { color: C.textMuted }]}>Vazgeç</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Report Reason Modal */}
      <Modal
        visible={!!reportPost}
        transparent
        animationType="slide"
        onRequestClose={() => setReportPost(null)}
      >
        <KeyboardAvoidingView
          style={styles.sheetOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.reportCard, { backgroundColor: C.card, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.reportHeader}>
              <Text style={[styles.reportTitle, { color: C.text }]}>Paylaşımı Şikâyet Et</Text>
              <TouchableOpacity onPress={() => setReportPost(null)}>
                <Ionicons name="close" size={22} color={C.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.reportSub, { color: C.textMuted }]}>
              Lütfen şikâyet nedenini seçin. Şikâyet edilen paylaşım akışınızdan gizlenir.
            </Text>
            <View style={styles.reasonList}>
              {REPORT_REASONS.map((reason) => {
                const active = reportReason === reason;
                return (
                  <TouchableOpacity
                    key={reason}
                    style={[
                      styles.reasonRow,
                      { borderColor: active ? C.primary : C.border, backgroundColor: active ? C.green50 : C.background },
                    ]}
                    onPress={() => setReportReason(reason)}
                  >
                    <Ionicons
                      name={active ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={active ? C.primary : C.textMuted}
                    />
                    <Text style={[styles.reasonRowText, { color: C.text }]}>{reason}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={[styles.reportDetailsInput, { backgroundColor: C.background, color: C.text, borderColor: C.border }]}
              placeholder="Ek açıklama (isteğe bağlı)"
              placeholderTextColor={C.textMuted}
              value={reportDetails}
              onChangeText={setReportDetails}
              multiline
              maxLength={300}
            />
            <TouchableOpacity
              style={[styles.reportSubmitBtn, { backgroundColor: C.error }, submittingReport && { opacity: 0.6 }]}
              onPress={handleSubmitReport}
              disabled={submittingReport}
            >
              {submittingReport ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.reportSubmitText}>Şikâyeti Gönder</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  authBanner: {
    marginHorizontal: 20,
    marginBottom: 6,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    gap: 10,
    ...Shadow.sm,
  },
  authBannerInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  authBannerText: { flex: 1, fontSize: 13, fontWeight: '500', lineHeight: 18 },
  authBannerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  authBannerBtnOutline: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
  },
  authBannerBtnOutlineText: { fontSize: 13, fontWeight: '700' },
  authBannerBtnPrimary: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  authBannerBtnPrimaryText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  commentAuthGate: { padding: 16, borderTopWidth: 1, gap: 10 },
  commentAuthTextRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  commentAuthText: { flex: 1, fontSize: 13, fontWeight: '500', lineHeight: 18 },
  commentAuthBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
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
  commentBubbleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  commentAuthor: { fontSize: 12, fontWeight: '700' },
  commentContent: { fontSize: 13, lineHeight: 18 },
  commentInputArea: { padding: 16, borderTopWidth: 1, gap: 8 },
  commentNameInput: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1 },
  commentInputRow: { flexDirection: 'row', gap: 8 },
  commentInput: { flex: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  emptyComments: { alignItems: 'center', padding: 30 },
  emptyCommentsText: { fontSize: 13, textAlign: 'center' },
  moreBtn: { padding: 4, marginLeft: 2 },
  inlineReportBox: { marginHorizontal: 16, marginTop: 10, borderRadius: 14, padding: 14, borderWidth: 1, gap: 10 },
  inlineReportTitle: { fontSize: 14, fontWeight: '700' },
  reasonWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reasonChip: { borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1 },
  reasonChipText: { fontSize: 12, fontWeight: '600' },
  inlineReportActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, alignItems: 'center' },
  inlineCancelBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  inlineSubmitBtn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 7 },
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheetCard: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, gap: 10 },
  sheetTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4, textAlign: 'center' },
  sheetAction: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  sheetActionText: { fontSize: 15, fontWeight: '600' },
  sheetCancelBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  sheetCancelText: { fontSize: 15, fontWeight: '700' },
  reportCard: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, gap: 12 },
  reportHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reportTitle: { fontSize: 18, fontWeight: '800' },
  reportSub: { fontSize: 13, lineHeight: 19 },
  reasonList: { gap: 8 },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
  reasonRowText: { fontSize: 14, fontWeight: '500', flex: 1 },
  reportDetailsInput: { borderRadius: 12, padding: 12, borderWidth: 1, fontSize: 14, minHeight: 72, textAlignVertical: 'top' },
  reportSubmitBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  reportSubmitText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
