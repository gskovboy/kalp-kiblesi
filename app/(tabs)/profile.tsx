import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Alert,
  StatusBar,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useSupporter } from '@/contexts/SupporterContext';
import { getZikirTotal, getAminTotal } from '@/lib/spiritualStats';
import { syncNotificationsWithSavedSettings } from '@/lib/notifications';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getCurrentAuthUser, AuthUserSummary } from '@/lib/account';
import {
  DuaPost,
  UserDuaComment,
  fetchMyDuaPosts,
  fetchMyDuaComments,
  deleteDuaPost,
  deleteDuaComment,
  formatRelativeTime,
} from '@/lib/duaFeed';

const PROFILE_KEY = '@nuryolu_profile';
const PROFILE_KEY_OLD = '@islamimate_profile';
const SETTINGS_KEY = '@nuryolu_settings';
const SETTINGS_KEY_OLD = '@islamimate_settings';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
}

const DEFAULT_PROFILE: UserProfile = {
  firstName: '',
  lastName: '',
  email: '',
};

const CITIES = [
  'İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya',
  'Adana', 'Konya', 'Gaziantep', 'Kayseri', 'Trabzon',
];

const COMPARISON_FEATURES = [
  { label: 'Temel Araçlar', free: true, premium: true },
  { label: 'Reklamsız Deneyim', free: false, premium: true },
  { label: 'Sınırsız Kalp Kıblesi AI', free: false, premium: true },
  { label: 'Cuma Mesajları', free: true, premium: true },
  { label: 'Tek Seferlik Ödeme', free: false, premium: true },
];

// ───────────────────────────────────────────────────────
// Animated Stat Badge Component
// ───────────────────────────────────────────────────────
function StatBadge({
  icon,
  label,
  count,
  accentColor,
  bgColor,
  textColor,
}: {
  icon: string;
  label: string;
  count: number;
  accentColor: string;
  bgColor: string;
  textColor: string;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scaleAnim.setValue(1);
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.18,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 3,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={handlePress} style={{ flex: 1 }}>
      <Animated.View
        style={[
          styles.statBadge,
          { backgroundColor: bgColor, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Text style={styles.statBadgeIcon}>{icon}</Text>
        <Text style={[styles.statBadgeCount, { color: accentColor }]}>
          {count.toLocaleString('tr-TR')}
        </Text>
        <Text style={[styles.statBadgeLabel, { color: textColor }]}>{label}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

// ───────────────────────────────────────────────────────
// Avatar Frame Component with Islamic Motifs
// ───────────────────────────────────────────────────────
function AvatarFrame({
  letter,
  primaryColor,
  goldColor,
  isDark,
}: {
  letter: string;
  primaryColor: string;
  goldColor: string;
  isDark: boolean;
}) {
  const avatarBg = isDark ? '#1A1F2E' : primaryColor;
  const letterColor = isDark ? goldColor : '#FFFFFF';

  // Decorative dots at 8 positions around the frame
  const dots = [0, 45, 90, 135, 180, 225, 270, 315];
  const outerRadius = 55;

  return (
    <View style={styles.avatarFrameContainer}>
      {/* Outer decorative ring */}
      <View
        style={[
          styles.avatarOuterRing,
          { borderColor: primaryColor + '35' },
        ]}
      />
      {/* Gold middle ring */}
      <View style={[styles.avatarMiddleRing, { borderColor: goldColor }]}>
        {/* Inner avatar */}
        <View style={[styles.avatarInner, { backgroundColor: avatarBg }]}>
          <Text style={[styles.avatarLetter, { color: letterColor }]}>
            {letter}
          </Text>
        </View>
      </View>
      {/* Decorative accent dots */}
      {dots.map((angle) => {
        const rad = (angle * Math.PI) / 180;
        const x = outerRadius + Math.cos(rad) * 52 - 4;
        const y = outerRadius + Math.sin(rad) * 52 - 4;
        const isCardinal = angle % 90 === 0;
        return (
          <View
            key={angle}
            style={[
              styles.avatarDot,
              {
                backgroundColor: isCardinal ? goldColor : goldColor + '60',
                width: isCardinal ? 8 : 5,
                height: isCardinal ? 8 : 5,
                borderRadius: isCardinal ? 4 : 2.5,
                left: x + (isCardinal ? 0 : 1.5),
                top: y + (isCardinal ? 0 : 1.5),
              },
            ]}
          />
        );
      })}
    </View>
  );
}

// ───────────────────────────────────────────────────────
// Membership Comparison Card with Shimmer
// ───────────────────────────────────────────────────────
function MembershipCard({
  isPremium,
  C,
  onUpgrade,
}: {
  isPremium: boolean;
  C: ReturnType<typeof useTheme>['C'];
  onUpgrade: () => void;
}) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 2500,
        useNativeDriver: true,
      })
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_WIDTH, SCREEN_WIDTH],
  });

  return (
    <View style={[styles.membershipCard, { backgroundColor: C.card, borderColor: C.border }]}>
      {/* Header */}
      <View style={[styles.membershipHeader, { backgroundColor: isPremium ? C.gold + '15' : C.primaryBg }]}>
        <Text style={styles.membershipHeaderIcon}>{isPremium ? '✨' : '⭐'}</Text>
        <Text style={[styles.membershipHeaderTitle, { color: isPremium ? C.goldDark : C.primary }]}>
          {isPremium ? 'Destekçi Ayrıcalıkları' : 'Destekçi Avantajları'}
        </Text>
      </View>

      {/* Table Header */}
      <View style={[styles.tableHeaderRow, { borderBottomColor: C.divider }]}>
        <Text style={[styles.tableHeaderLabel, { color: C.textMuted, flex: 1.5 }]}>Özellik</Text>
        <Text style={[styles.tableHeaderLabel, { color: C.textMuted, flex: 1, textAlign: 'center' }]}>
          Ücretsiz
        </Text>
        <View style={{ flex: 1, alignItems: 'center', overflow: 'hidden', position: 'relative' }}>
          <Text style={[styles.tableHeaderLabel, { color: C.gold, fontWeight: '800' }]}>
            Destekçi
          </Text>
          {/* Shimmer overlay on Premium column header */}
          <Animated.View
            style={[
              styles.shimmerOverlay,
              { transform: [{ translateX: shimmerTranslateX }] },
            ]}
          >
            <View style={[styles.shimmerStreak, { backgroundColor: C.gold + '20' }]} />
          </Animated.View>
        </View>
      </View>

      {/* Table Rows */}
      {COMPARISON_FEATURES.map((feature, idx) => (
        <View
          key={feature.label}
          style={[
            styles.tableRow,
            idx < COMPARISON_FEATURES.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.divider },
          ]}
        >
          <Text style={[styles.tableFeatureLabel, { color: C.text, flex: 1.5 }]}>
            {feature.label}
          </Text>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Ionicons
              name={feature.free ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={feature.free ? C.success : C.textMuted + '60'}
            />
          </View>
          <View style={{ flex: 1, alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
            <Ionicons
              name={feature.premium ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={feature.premium ? C.gold : C.textMuted + '60'}
            />
            {/* Shimmer on premium column */}
            <Animated.View
              style={[
                styles.shimmerOverlay,
                { transform: [{ translateX: shimmerTranslateX }] },
              ]}
            >
              <View style={[styles.shimmerStreak, { backgroundColor: C.gold + '10' }]} />
            </Animated.View>
          </View>
        </View>
      ))}

      {/* CTA */}
      {!isPremium && (
        <TouchableOpacity
          style={[styles.membershipCTA, { backgroundColor: C.gold }]}
          onPress={onUpgrade}
          activeOpacity={0.85}
        >
          <Ionicons name="heart" size={18} color="#fff" style={{ marginRight: 6 }} />
          <Text style={styles.membershipCTAText}>Destekçi Ol</Text>
        </TouchableOpacity>
      )}
      {isPremium && (
        <View style={[styles.premiumActiveBar, { backgroundColor: C.gold + '15' }]}>
          <Ionicons name="shield-checkmark" size={16} color={C.gold} />
          <Text style={[styles.premiumActiveText, { color: C.goldDark }]}>
            Kalp Kıblesi Destekçisi · Teşekkürler 🤲
          </Text>
        </View>
      )}
    </View>
  );
}

// ───────────────────────────────────────────────────────
// Success Toast Component
// ───────────────────────────────────────────────────────
function SuccessToast({
  visible,
  opacity,
  scale,
  primaryColor,
}: {
  visible: boolean;
  opacity: Animated.Value;
  scale: Animated.Value;
  primaryColor: string;
}) {
  if (!visible) return null;
  return (
    <Animated.View
      style={[
        styles.successToast,
        {
          opacity,
          transform: [{ scale }],
          backgroundColor: primaryColor,
        },
      ]}
    >
      <Ionicons name="checkmark-circle" size={22} color="#fff" />
      <Text style={styles.successToastText}>Başarıyla Güncellendi!</Text>
    </Animated.View>
  );
}

// ───────────────────────────────────────────────────────
// Edit Profile Modal
// ───────────────────────────────────────────────────────
function EditProfileModal({
  visible,
  onClose,
  profile,
  onSave,
  locationMode,
  city,
  onLocationModeChange,
  onCityChange,
  C,
}: {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
  locationMode: 'manual' | 'automatic';
  city: string;
  onLocationModeChange: (mode: 'manual' | 'automatic') => void;
  onCityChange: (city: string) => void;
  C: ReturnType<typeof useTheme>['C'];
}) {
  const insets = useSafeAreaInsets();
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [email, setEmail] = useState(profile.email);
  const [locMode, setLocMode] = useState(locationMode);
  const [selectedCity, setSelectedCity] = useState(city);

  useEffect(() => {
    if (visible) {
      setFirstName(profile.firstName);
      setLastName(profile.lastName);
      setEmail(profile.email);
      setLocMode(locationMode);
      setSelectedCity(city);
    }
  }, [visible, profile, locationMode, city]);

  const handleSave = () => {
    onSave({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() });
    onLocationModeChange(locMode);
    onCityChange(selectedCity);
  };

  const topInset = Platform.OS === 'android' ? Math.max(insets.top, StatusBar.currentHeight ?? 0) : 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.modalContainer, { backgroundColor: C.background, paddingTop: topInset }]}>
          {/* Modal Header */}
          <View style={[styles.modalHeader, { borderBottomColor: C.border }]}>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={{ width: 40, height: 36, justifyContent: 'center', alignItems: 'flex-start' }}
            >
              <Ionicons name="close" size={24} color={C.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: C.text }]}>Profili Düzenle</Text>
            <TouchableOpacity
              style={[styles.modalSaveBtn, { backgroundColor: C.primary }]}
              onPress={handleSave}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.modalSaveBtnText}>Kaydet</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.modalScrollContent, { paddingBottom: insets.bottom + 24 }]}
          >
            {/* Avatar Preview */}
            <View style={styles.modalAvatarPreview}>
              <View style={[styles.modalAvatarCircle, { backgroundColor: C.primary }]}>
                <Text style={styles.modalAvatarLetter}>
                  {firstName ? firstName[0].toUpperCase() : '🌙'}
                </Text>
              </View>
              <Text style={[styles.modalAvatarHint, { color: C.textMuted }]}>
                İlk harfiniz avatar olarak gösterilir
              </Text>
            </View>

            {/* Personal Info Section */}
            <Text style={[styles.modalSectionTitle, { color: C.textMuted }]}>KİŞİSEL BİLGİLER</Text>
            <View style={[styles.modalInputCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.modalInputGroup}>
                <Text style={[styles.modalInputLabel, { color: C.textLight }]}>Ad</Text>
                <TextInput
                  style={[styles.modalInput, { color: C.text, borderColor: C.divider }]}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Adınız"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                />
              </View>
              <View style={[styles.modalDivider, { backgroundColor: C.divider }]} />
              <View style={styles.modalInputGroup}>
                <Text style={[styles.modalInputLabel, { color: C.textLight }]}>Soyad</Text>
                <TextInput
                  style={[styles.modalInput, { color: C.text, borderColor: C.divider }]}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Soyadınız"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                />
              </View>
              <View style={[styles.modalDivider, { backgroundColor: C.divider }]} />
              <View style={styles.modalInputGroup}>
                <Text style={[styles.modalInputLabel, { color: C.textLight }]}>E-posta</Text>
                <TextInput
                  style={[styles.modalInput, { color: C.text, borderColor: C.divider }]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="ornek@email.com"
                  placeholderTextColor={C.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Location Section */}
            <Text style={[styles.modalSectionTitle, { color: C.textMuted }]}>KONUM TERCİHLERİ</Text>
            <View style={[styles.modalInputCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.modalLocationRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalInputLabel, { color: C.text, fontWeight: '600' }]}>
                    Otomatik Konum
                  </Text>
                  <Text style={[styles.modalLocationHint, { color: C.textMuted }]}>
                    GPS ile konumunuzu otomatik belirleyin
                  </Text>
                </View>
                <Switch
                  value={locMode === 'automatic'}
                  onValueChange={(v) => setLocMode(v ? 'automatic' : 'manual')}
                  trackColor={{ false: C.border, true: C.primary }}
                  thumbColor="#fff"
                />
              </View>
              {locMode === 'manual' && (
                <>
                  <View style={[styles.modalDivider, { backgroundColor: C.divider }]} />
                  <View style={styles.modalCitySection}>
                    <Text style={[styles.modalInputLabel, { color: C.textLight, marginBottom: 10 }]}>
                      Şehir Seçin
                    </Text>
                    <View style={styles.modalCityGrid}>
                      {CITIES.map((c) => (
                        <TouchableOpacity
                          key={c}
                          style={[
                            styles.modalCityChip,
                            { backgroundColor: C.background, borderColor: C.border },
                            selectedCity === c && { backgroundColor: C.primary, borderColor: C.primary },
                          ]}
                          onPress={() => setSelectedCity(c)}
                        >
                          <Text
                            style={[
                              styles.modalCityChipText,
                              { color: C.textLight },
                              selectedCity === c && { color: '#fff', fontWeight: '700' },
                            ]}
                          >
                            {c}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </>
              )}
            </View>

            {/* Info Note */}
            <View style={[styles.modalInfoNote, { backgroundColor: C.primaryBg, borderColor: C.primary + '30' }]}>
              <Ionicons name="information-circle-outline" size={16} color={C.primary} />
              <Text style={[styles.modalInfoNoteText, { color: C.primary }]}>
                Bilgileriniz yalnızca cihazınızda saklanır ve paylaşılmaz.
              </Text>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ───────────────────────────────────────────────────────
// My Messages Modal (Full 3-Month History)
// ───────────────────────────────────────────────────────
function MyMessagesModal({
  visible,
  onClose,
  activeTab,
  onTabChange,
  posts,
  comments,
  loading,
  onRefresh,
  onDeletePost,
  onDeleteComment,
  C,
}: {
  visible: boolean;
  onClose: () => void;
  activeTab: 'posts' | 'comments';
  onTabChange: (tab: 'posts' | 'comments') => void;
  posts: DuaPost[];
  comments: UserDuaComment[];
  loading: boolean;
  onRefresh: () => void;
  onDeletePost: (postId: string) => void;
  onDeleteComment: (commentId: string) => void;
  C: ReturnType<typeof useTheme>['C'];
}) {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === 'android' ? Math.max(insets.top, StatusBar.currentHeight ?? 0) : 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.modalContainer, { backgroundColor: C.background, paddingTop: topInset }]}>
        <View style={[styles.modalHeader, { borderBottomColor: C.border }]}>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ width: 40, height: 36, justifyContent: 'center', alignItems: 'flex-start' }}
          >
            <Ionicons name="close" size={24} color={C.text} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: C.text }]}>Yazdığım Mesajlar</Text>
          <TouchableOpacity
            onPress={onRefresh}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{ width: 40, height: 36, justifyContent: 'center', alignItems: 'flex-end' }}
          >
            <Ionicons name="refresh-outline" size={20} color={C.primary} />
          </TouchableOpacity>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8, gap: 10 }}>
          <View style={[styles.myMsgSegmented, { backgroundColor: C.card, borderColor: C.border }]}>
            <TouchableOpacity
              style={[
                styles.myMsgTabBtn,
                activeTab === 'posts' && { backgroundColor: C.primary },
              ]}
              onPress={() => onTabChange('posts')}
            >
              <Text
                style={[
                  styles.myMsgTabText,
                  { color: activeTab === 'posts' ? '#fff' : C.textMuted },
                ]}
              >
                Dualarım ({posts.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.myMsgTabBtn,
                activeTab === 'comments' && { backgroundColor: C.primary },
              ]}
              onPress={() => onTabChange('comments')}
            >
              <Text
                style={[
                  styles.myMsgTabText,
                  { color: activeTab === 'comments' ? '#fff' : C.textMuted },
                ]}
              >
                Yorumlarım ({comments.length})
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.myMsgRetentionHint, { color: C.textMuted }]}>
            Dua Kardeşliği mesajları en fazla 3 ay saklanır.
          </Text>
        </View>

        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={C.primary} />
          </View>
        ) : activeTab === 'posts' ? (
          <FlatList
            data={posts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 12 }}
            ListEmptyComponent={
              <View style={styles.myMsgEmptyBox}>
                <Ionicons name="chatbubbles-outline" size={32} color={C.textMuted} />
                <Text style={[styles.myMsgEmptyText, { color: C.textMuted }]}>
                  Son 3 ayda paylaştığınız bir dua bulunmuyor.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={[styles.myMsgFullCard, { backgroundColor: C.card, borderColor: C.border }]}>
                <View style={styles.myMsgItemTop}>
                  <View style={styles.myMsgMetaRow}>
                    {item.is_anonymous && (
                      <View style={[styles.myMsgAnonPill, { backgroundColor: C.amber50 }]}>
                        <Text style={[styles.myMsgAnonText, { color: C.goldDark }]}>Anonim</Text>
                      </View>
                    )}
                    <Text style={[styles.myMsgTime, { color: C.textMuted }]}>
                      {formatRelativeTime(item.created_at)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => onDeletePost(item.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={C.error} />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.myMsgBody, { color: C.text }]}>{item.content}</Text>
                <View style={styles.myMsgFooterRow}>
                  <Text style={[styles.myMsgAminText, { color: C.primary }]}>
                    🤲 {item.amin_count} Amin
                  </Text>
                </View>
              </View>
            )}
          />
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 12 }}
            ListEmptyComponent={
              <View style={styles.myMsgEmptyBox}>
                <Ionicons name="chatbubble-ellipses-outline" size={32} color={C.textMuted} />
                <Text style={[styles.myMsgEmptyText, { color: C.textMuted }]}>
                  Son 3 ayda yazdığınız bir yorum bulunmuyor.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={[styles.myMsgFullCard, { backgroundColor: C.card, borderColor: C.border }]}>
                <View style={styles.myMsgItemTop}>
                  <Text style={[styles.myMsgTime, { color: C.textMuted }]}>
                    {formatRelativeTime(item.created_at)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => onDeleteComment(item.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={C.error} />
                  </TouchableOpacity>
                </View>
                {item.post_content && (
                  <View style={[styles.myMsgParentQuote, { backgroundColor: C.background, borderLeftColor: C.primary }]}>
                    <Text style={[styles.myMsgParentLabel, { color: C.textMuted }]} numberOfLines={1}>
                      Yanıtlanan dua ({item.post_is_anonymous ? 'Anonim Kardeş' : item.post_author_name || 'Üye'}):
                    </Text>
                    <Text style={[styles.myMsgParentText, { color: C.textLight }]} numberOfLines={2}>
                      {item.post_content}
                    </Text>
                  </View>
                )}
                <Text style={[styles.myMsgBody, { color: C.text }]}>{item.content}</Text>
              </View>
            )}
          />
        )}
      </View>
    </Modal>
  );
}

// ───────────────────────────────────────────────────────
// Main Profile Screen
// ───────────────────────────────────────────────────────
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C, isDark, toggleTheme } = useTheme();

  const { isSupporter: isPremium } = useSupporter();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [zikirTotal, setZikirTotal] = useState(0);
  const [aminTotal, setAminTotal] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [locationMode, setLocationMode] = useState<'manual' | 'automatic'>('manual');
  const [city, setCity] = useState('İstanbul');
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [myPosts, setMyPosts] = useState<DuaPost[]>([]);
  const [myComments, setMyComments] = useState<UserDuaComment[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesTab, setMessagesTab] = useState<'posts' | 'comments'>('posts');
  const [showAllMessagesModal, setShowAllMessagesModal] = useState(false);

  const successOpacity = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.5)).current;

  const loadMyMessages = useCallback(async () => {
    const user = await getCurrentAuthUser();
    setAuthUser(user);
    if (!user || !isSupabaseConfigured) {
      setMyPosts([]);
      setMyComments([]);
      return;
    }
    setLoadingMessages(true);
    try {
      const [postsData, commentsData] = await Promise.all([
        fetchMyDuaPosts(),
        fetchMyDuaComments(),
      ]);
      setMyPosts(postsData);
      setMyComments(commentsData);
    } catch {
      // Silently ignore offline fetch issues
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  // Load profile data
  useEffect(() => {
    loadProfile();
    loadSettings();
    loadMyMessages();
    const { data: authListener } = isSupabaseConfigured
      ? supabase.auth.onAuthStateChange(() => {
          loadMyMessages();
        })
      : { data: { subscription: null } };
    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [loadMyMessages]);

  // Refresh profile, settings, stats & user messages when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadProfile();
      loadSettings();
      loadStats();
      loadMyMessages();
    }, [loadMyMessages])
  );

  const loadProfile = async () => {
    try {
      let val = await AsyncStorage.getItem(PROFILE_KEY);
      if (!val) val = await AsyncStorage.getItem(PROFILE_KEY_OLD);
      if (val) {
        const saved = JSON.parse(val);
        setProfile({ ...DEFAULT_PROFILE, ...saved });
      } else {
        setProfile(DEFAULT_PROFILE);
      }
    } catch {
      setProfile(DEFAULT_PROFILE);
    }
  };

  const loadSettings = async () => {
    try {
      let val = await AsyncStorage.getItem(SETTINGS_KEY);
      if (!val) val = await AsyncStorage.getItem(SETTINGS_KEY_OLD);
      if (val) {
        const saved = JSON.parse(val);
        setLocationMode(saved.autoLocation ? 'automatic' : 'manual');
        setCity(saved.city || 'İstanbul');
      } else {
        setLocationMode('manual');
        setCity('İstanbul');
      }
    } catch {
      setLocationMode('manual');
      setCity('İstanbul');
    }
  };

  const loadStats = async () => {
    const [zikir, amin] = await Promise.all([getZikirTotal(), getAminTotal()]);
    setZikirTotal(zikir);
    setAminTotal(amin);
  };

  const handleSaveProfile = async (updatedProfile: UserProfile) => {
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updatedProfile));
      await AsyncStorage.removeItem(PROFILE_KEY_OLD); // cleanup old key
      setProfile(updatedProfile);
      setShowEditModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      triggerSuccessToast();
    } catch {
      // Handle error silently
    }
  };

  const handleLocationModeChange = async (mode: 'manual' | 'automatic') => {
    if (mode === 'automatic') {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Konum İzni', 'Otomatik konum için konum izni gereklidir.');
        return;
      }
    }
    setLocationMode(mode);
    try {
      let val = await AsyncStorage.getItem(SETTINGS_KEY);
      if (!val) val = await AsyncStorage.getItem(SETTINGS_KEY_OLD);
      const current = val ? JSON.parse(val) : {};
      await AsyncStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ...current, autoLocation: mode === 'automatic' })
      );
      await syncNotificationsWithSavedSettings({ requestPermission: false });
    } catch {
      // Handle silently
    }
  };

  const handleCityChange = async (newCity: string) => {
    setCity(newCity);
    try {
      let val = await AsyncStorage.getItem(SETTINGS_KEY);
      if (!val) val = await AsyncStorage.getItem(SETTINGS_KEY_OLD);
      const current = val ? JSON.parse(val) : {};
      await AsyncStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ...current, city: newCity })
      );
      await syncNotificationsWithSavedSettings({ requestPermission: false });
    } catch {
      // Handle silently
    }
  };

  const triggerSuccessToast = () => {
    setShowSuccessToast(true);
    successOpacity.setValue(0);
    successScale.setValue(0.5);
    Animated.parallel([
      Animated.spring(successScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setTimeout(() => {
        Animated.timing(successOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }).start(() => {
          setShowSuccessToast(false);
        });
      }, 1500);
    });
  };

  const handleDeleteMyPost = (postId: string) => {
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
              await deleteDuaPost(postId);
              setMyPosts((prev) => prev.filter((p) => p.id !== postId));
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Paylaşım silinemedi.';
              Alert.alert('Hata', msg);
            }
          },
        },
      ]
    );
  };

  const handleDeleteMyComment = (commentId: string) => {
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
              await deleteDuaComment(commentId);
              setMyComments((prev) => prev.filter((c) => c.id !== commentId));
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Yorum silinemedi.';
              Alert.alert('Hata', msg);
            }
          },
        },
      ]
    );
  };

  const displayName = profile.firstName
    ? `${profile.firstName}${profile.lastName ? ' ' + profile.lastName : ''}`
    : 'Kullanıcı';
  const avatarLetter = profile.firstName ? profile.firstName[0].toUpperCase() : '☪';
  const membershipLabel = isPremium ? 'Kalp Kıblesi Destekçisi' : 'Kalp Kıblesi Üyesi';
  const membershipIcon = isPremium ? 'heart' : 'leaf';
  const membershipColor = isPremium ? C.gold : C.primary;

  const quickLinks = [
    {
      id: 'theme',
      icon: (isDark ? 'sunny-outline' : 'moon-outline') as keyof typeof Ionicons.glyphMap,
      label: isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç',
      onPress: toggleTheme,
      bg: C.card,
      color: C.gold,
    },
    {
      id: 'settings',
      icon: 'settings-outline' as keyof typeof Ionicons.glyphMap,
      label: 'Ayarlar',
      onPress: () => router.push('/settings'),
      bg: C.card,
      color: C.textLight,
    },
    {
      id: 'zikirmatik',
      icon: 'radio-button-on' as keyof typeof Ionicons.glyphMap,
      label: 'Zikirmatik',
      onPress: () => router.push('/tools/zikirmatik'),
      bg: C.green50,
      color: C.primary,
    },
    {
      id: 'premium',
      icon: 'heart' as keyof typeof Ionicons.glyphMap,
      label: isPremium ? 'Kalp Kıblesi Destekçisi' : 'Destekçi Ol',
      onPress: () => router.push('/premium'),
      bg: C.goldBg,
      color: C.gold,
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: C.background, paddingTop: insets.top }]}>
      {/* Success Toast */}
      <SuccessToast
        visible={showSuccessToast}
        opacity={successOpacity}
        scale={successScale}
        primaryColor={C.primary}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
        {/* ── Profile Header ── */}
        <View style={styles.profileHeader}>
          <AvatarFrame
            letter={avatarLetter}
            primaryColor={C.primary}
            goldColor={C.gold}
            isDark={isDark}
          />

          <Text style={[styles.displayName, { color: C.text }]}>{displayName}</Text>

          {/* Membership Badge */}
          <View style={[styles.membershipBadge, { backgroundColor: membershipColor + '18' }]}>
            <Ionicons name={membershipIcon as keyof typeof Ionicons.glyphMap} size={14} color={membershipColor} />
            <Text style={[styles.membershipBadgeText, { color: membershipColor }]}>
              {membershipLabel}
            </Text>
          </View>

          {/* Edit Profile Button */}
          <TouchableOpacity
            style={[styles.editProfileBtn, { borderColor: C.border, backgroundColor: C.card }]}
            onPress={() => setShowEditModal(true)}
            activeOpacity={0.75}
          >
            <Ionicons name="pencil-outline" size={16} color={C.primary} />
            <Text style={[styles.editProfileBtnText, { color: C.primary }]}>Profili Düzenle</Text>
          </TouchableOpacity>
        </View>

        {/* ── Spiritual Stats ── */}
        <View style={styles.statsSection}>
          <Text style={[styles.sectionLabel, { color: C.textMuted }]}>MANEVİ İSTATİSTİKLER</Text>
          <View style={styles.statsRow}>
            <StatBadge
              icon="🤲"
              label="Toplam Amin"
              count={aminTotal}
              accentColor={C.primary}
              bgColor={C.card}
              textColor={C.textLight}
            />
            <StatBadge
              icon="📿"
              label="Toplam Zikir"
              count={zikirTotal}
              accentColor={C.gold}
              bgColor={C.card}
              textColor={C.textLight}
            />
          </View>
        </View>

        {/* ── My Written Messages (Dua Kardeşliği) ── */}
        <View style={styles.myMessagesSection}>
          <View style={styles.myMsgHeaderRow}>
            <Text style={[styles.sectionLabel, { color: C.textMuted, marginBottom: 0 }]}>
              YAZDIĞIM MESAJLAR
            </Text>
            <View style={[styles.myMsgRetentionBadge, { backgroundColor: C.primaryBg }]}>
              <Ionicons name="time-outline" size={12} color={C.primary} />
              <Text style={[styles.myMsgRetentionBadgeText, { color: C.primary }]}>
                En fazla 3 ay
              </Text>
            </View>
          </View>

          {!authUser ? (
            <View style={[styles.myMsgCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.myMsgAuthPrompt}>
                <View style={[styles.myMsgAuthIcon, { backgroundColor: C.primaryBg }]}>
                  <Ionicons name="chatbubbles-outline" size={22} color={C.primary} />
                </View>
                <Text style={[styles.myMsgAuthTitle, { color: C.text }]}>
                  Dua ve Yorum Geçmişiniz
                </Text>
                <Text style={[styles.myMsgAuthDesc, { color: C.textMuted }]}>
                  Dua Kardeşliği bölümünde paylaştığınız dua ve yorumları burada görüntülemek için üye girişi yapın.
                </Text>
                <View style={styles.myMsgAuthBtns}>
                  <TouchableOpacity
                    style={[styles.myMsgAuthBtnOutline, { borderColor: C.primary }]}
                    onPress={() => router.push('/(auth)/signup')}
                  >
                    <Text style={[styles.myMsgAuthBtnOutlineText, { color: C.primary }]}>Üye Ol</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.myMsgAuthBtnPrimary, { backgroundColor: C.primary }]}
                    onPress={() => router.push('/(auth)/login')}
                  >
                    <Text style={styles.myMsgAuthBtnPrimaryText}>Giriş Yap</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : (
            <View style={[styles.myMsgCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.myMsgTopBar}>
                <View style={[styles.myMsgSegmented, { backgroundColor: C.background, borderColor: C.border, flex: 1 }]}>
                  <TouchableOpacity
                    style={[
                      styles.myMsgTabBtn,
                      messagesTab === 'posts' && { backgroundColor: C.primary },
                    ]}
                    onPress={() => setMessagesTab('posts')}
                  >
                    <Text
                      style={[
                        styles.myMsgTabText,
                        { color: messagesTab === 'posts' ? '#fff' : C.textMuted },
                      ]}
                    >
                      Dualarım ({myPosts.length})
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.myMsgTabBtn,
                      messagesTab === 'comments' && { backgroundColor: C.primary },
                    ]}
                    onPress={() => setMessagesTab('comments')}
                  >
                    <Text
                      style={[
                        styles.myMsgTabText,
                        { color: messagesTab === 'comments' ? '#fff' : C.textMuted },
                      ]}
                    >
                      Yorumlarım ({myComments.length})
                    </Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={loadMyMessages}
                  style={styles.myMsgRefreshBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="refresh-outline" size={18} color={C.textMuted} />
                </TouchableOpacity>
              </View>

              {loadingMessages && myPosts.length === 0 && myComments.length === 0 ? (
                <View style={styles.myMsgLoadingBox}>
                  <ActivityIndicator size="small" color={C.primary} />
                </View>
              ) : messagesTab === 'posts' ? (
                myPosts.length === 0 ? (
                  <View style={styles.myMsgEmptyBox}>
                    <Text style={[styles.myMsgEmptyText, { color: C.textMuted }]}>
                      Son 3 ayda paylaştığınız bir dua bulunmuyor.
                    </Text>
                    <TouchableOpacity
                      style={[styles.myMsgGoBtn, { backgroundColor: C.primaryBg }]}
                      onPress={() => router.push('/(tabs)/dua')}
                    >
                      <Text style={[styles.myMsgGoBtnText, { color: C.primary }]}>
                        Dua Kardeşliği’ne Git
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View>
                    {myPosts.slice(0, 3).map((post, idx) => (
                      <View
                        key={post.id}
                        style={[
                          styles.myMsgItem,
                          idx < Math.min(myPosts.length, 3) - 1 && {
                            borderBottomWidth: 1,
                            borderBottomColor: C.divider,
                          },
                        ]}
                      >
                        <View style={styles.myMsgItemTop}>
                          <View style={styles.myMsgMetaRow}>
                            {post.is_anonymous && (
                              <View style={[styles.myMsgAnonPill, { backgroundColor: C.amber50 }]}>
                                <Text style={[styles.myMsgAnonText, { color: C.goldDark }]}>Anonim</Text>
                              </View>
                            )}
                            <Text style={[styles.myMsgTime, { color: C.textMuted }]}>
                              {formatRelativeTime(post.created_at)}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => handleDeleteMyPost(post.id)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons name="trash-outline" size={16} color={C.error} />
                          </TouchableOpacity>
                        </View>
                        <Text style={[styles.myMsgBody, { color: C.text }]} numberOfLines={3}>
                          {post.content}
                        </Text>
                        <Text style={[styles.myMsgAminText, { color: C.primary }]}>
                          🤲 {post.amin_count} Amin
                        </Text>
                      </View>
                    ))}
                  </View>
                )
              ) : myComments.length === 0 ? (
                <View style={styles.myMsgEmptyBox}>
                  <Text style={[styles.myMsgEmptyText, { color: C.textMuted }]}>
                    Son 3 ayda yazdığınız bir yorum bulunmuyor.
                  </Text>
                  <TouchableOpacity
                    style={[styles.myMsgGoBtn, { backgroundColor: C.primaryBg }]}
                    onPress={() => router.push('/(tabs)/dua')}
                  >
                    <Text style={[styles.myMsgGoBtnText, { color: C.primary }]}>
                      Dua Kardeşliği’ne Git
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  {myComments.slice(0, 3).map((comment, idx) => (
                    <View
                      key={comment.id}
                      style={[
                        styles.myMsgItem,
                        idx < Math.min(myComments.length, 3) - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: C.divider,
                        },
                      ]}
                    >
                      <View style={styles.myMsgItemTop}>
                        <Text style={[styles.myMsgTime, { color: C.textMuted }]}>
                          {formatRelativeTime(comment.created_at)}
                        </Text>
                        <TouchableOpacity
                          onPress={() => handleDeleteMyComment(comment.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Ionicons name="trash-outline" size={16} color={C.error} />
                        </TouchableOpacity>
                      </View>
                      {comment.post_content && (
                        <Text style={[styles.myMsgReplyContext, { color: C.textMuted }]} numberOfLines={1}>
                          Yanıtlanan dua: {comment.post_content}
                        </Text>
                      )}
                      <Text style={[styles.myMsgBody, { color: C.text }]} numberOfLines={3}>
                        {comment.content}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {(myPosts.length > 0 || myComments.length > 0) && (
                <TouchableOpacity
                  style={[styles.myMsgViewAllBtn, { borderTopColor: C.divider }]}
                  onPress={() => setShowAllMessagesModal(true)}
                >
                  <Text style={[styles.myMsgViewAllText, { color: C.primary }]}>
                    Tüm Mesajları Gör ({myPosts.length + myComments.length})
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={C.primary} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* ── Membership Comparison Card ── */}
        <View style={styles.membershipSection}>
          <MembershipCard
            isPremium={isPremium}
            C={C}
            onUpgrade={() => router.push('/premium')}
          />
        </View>

        {/* ── Quick Links ── */}
        <View style={styles.quickLinksSection}>
          <Text style={[styles.sectionLabel, { color: C.textMuted }]}>HIZLI ERİŞİM</Text>
          <View style={[styles.quickLinksCard, { backgroundColor: C.card, borderColor: C.border }]}>
            {quickLinks.map((link, idx) => (
              <React.Fragment key={link.id}>
                <TouchableOpacity
                  style={styles.quickLinkItem}
                  onPress={link.onPress}
                  activeOpacity={0.7}
                >
                  <View style={[styles.quickLinkIcon, { backgroundColor: link.bg }]}>
                    <Ionicons name={link.icon} size={20} color={link.color} />
                  </View>
                  <Text style={[styles.quickLinkLabel, { color: C.text }]}>{link.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={C.border} />
                </TouchableOpacity>
                {idx < quickLinks.length - 1 && (
                  <View style={[styles.quickLinkDivider, { backgroundColor: C.divider }]} />
                )}
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* ── App Info Footer ── */}
        <View style={styles.appInfoFooter}>
          <Text style={[styles.appInfoTitle, { color: C.primary }]}>Kalp Kıblesi</Text>
          <Text style={[styles.appInfoVersion, { color: C.textMuted }]}>v1.0 • {isDark ? 'Koyu Tema' : 'Açık Tema'}</Text>
          <Text style={[styles.appInfoArabic, { color: C.gold }]}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <EditProfileModal
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
        profile={profile}
        onSave={handleSaveProfile}
        locationMode={locationMode}
        city={city}
        onLocationModeChange={handleLocationModeChange}
        onCityChange={handleCityChange}
        C={C}
      />

      {/* Full My Messages Modal */}
      <MyMessagesModal
        visible={showAllMessagesModal}
        onClose={() => setShowAllMessagesModal(false)}
        activeTab={messagesTab}
        onTabChange={setMessagesTab}
        posts={myPosts}
        comments={myComments}
        loading={loadingMessages}
        onRefresh={loadMyMessages}
        onDeletePost={handleDeleteMyPost}
        onDeleteComment={handleDeleteMyComment}
        C={C}
      />
    </View>
  );
}

// ───────────────────────────────────────────────────────
// Styles
// ───────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── Profile Header ──
  profileHeader: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  displayName: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 14,
    letterSpacing: 0.3,
  },
  membershipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 8,
  },
  membershipBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 1.5,
    ...Shadow.sm,
  },
  editProfileBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // ── Avatar Frame ──
  avatarFrameContainer: {
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOuterRing: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
  },
  avatarMiddleRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  avatarLetter: {
    fontSize: 36,
    fontWeight: '800',
  },
  avatarDot: {
    position: 'absolute',
  },

  // ── Stat Badges ──
  statsSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statBadge: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 4,
    ...Shadow.sm,
  },
  statBadgeIcon: {
    fontSize: 28,
    marginBottom: 2,
  },
  statBadgeCount: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statBadgeLabel: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Membership Card ──
  membershipSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  membershipCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    ...Shadow.sm,
  },
  membershipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  membershipHeaderIcon: {
    fontSize: 18,
  },
  membershipHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tableHeaderLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tableFeatureLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  shimmerOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  shimmerStreak: {
    width: 40,
    height: '100%',
    transform: [{ skewX: '-20deg' }],
  },
  membershipCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginVertical: 14,
    borderRadius: 12,
    paddingVertical: 13,
    ...Shadow.sm,
  },
  membershipCTAText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
  },
  premiumActiveBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginVertical: 14,
    borderRadius: 10,
  },
  premiumActiveText: {
    fontSize: 13,
    fontWeight: '700',
  },

  // ── Quick Links ──
  quickLinksSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  quickLinksCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    ...Shadow.sm,
  },
  quickLinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  quickLinkIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLinkLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  quickLinkDivider: {
    height: 1,
    marginHorizontal: 14,
  },

  // ── App Info Footer ──
  appInfoFooter: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  appInfoTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  appInfoVersion: {
    fontSize: 12,
    marginTop: 4,
  },
  appInfoArabic: {
    fontSize: 16,
    marginTop: 8,
    letterSpacing: 1,
  },

  // ── Success Toast ──
  successToast: {
    position: 'absolute',
    top: 100,
    left: 40,
    right: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    zIndex: 1000,
    ...Shadow.lg,
  },
  successToastText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },

  // ── Edit Profile Modal ──
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalSaveBtn: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  modalSaveBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  modalScrollContent: {
    padding: 20,
  },
  modalAvatarPreview: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalAvatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  modalAvatarLetter: {
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
  },
  modalAvatarHint: {
    fontSize: 12,
    marginTop: 8,
  },
  modalSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
    marginTop: 8,
  },
  modalInputCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 20,
    ...Shadow.sm,
  },
  modalInputGroup: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalInputLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  modalInput: {
    fontSize: 16,
    fontWeight: '500',
    paddingVertical: 4,
  },
  modalDivider: {
    height: 1,
    marginHorizontal: 16,
  },
  modalLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalLocationHint: {
    fontSize: 11,
    marginTop: 2,
  },
  modalCitySection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalCityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalCityChip: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
  modalCityChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  modalInfoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  modalInfoNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },

  // ── My Written Messages ──
  myMessagesSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  myMsgHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  myMsgRetentionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  myMsgRetentionBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  myMsgCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  myMsgAuthPrompt: {
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  myMsgAuthIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  myMsgAuthTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  myMsgAuthDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  myMsgAuthBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  myMsgAuthBtnOutline: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  myMsgAuthBtnOutlineText: {
    fontSize: 13,
    fontWeight: '700',
  },
  myMsgAuthBtnPrimary: {
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  myMsgAuthBtnPrimaryText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  myMsgTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
  },
  myMsgSegmented: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  myMsgTabBtn: {
    flex: 1,
    borderRadius: 9,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myMsgTabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  myMsgRefreshBtn: {
    padding: 6,
  },
  myMsgLoadingBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  myMsgEmptyBox: {
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 10,
  },
  myMsgEmptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  myMsgGoBtn: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  myMsgGoBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  myMsgItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  myMsgFullCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
    ...Shadow.sm,
  },
  myMsgItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  myMsgMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  myMsgAnonPill: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  myMsgAnonText: {
    fontSize: 11,
    fontWeight: '700',
  },
  myMsgTime: {
    fontSize: 11.5,
  },
  myMsgReplyContext: {
    fontSize: 11.5,
    fontStyle: 'italic',
  },
  myMsgParentQuote: {
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 2,
  },
  myMsgParentLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  myMsgParentText: {
    fontSize: 12,
    lineHeight: 17,
  },
  myMsgBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  myMsgFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  myMsgAminText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  myMsgViewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderTopWidth: 1,
    paddingVertical: 12,
  },
  myMsgViewAllText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  myMsgRetentionHint: {
    fontSize: 12,
    textAlign: 'center',
  },
});
