import React, { useState, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Modal,
  Share,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { QURAN_VERSES, QuranVerse } from '@/constants/islamicData';
import { SURAHS, SurahInfo } from '@/constants/quranSurahs';
import { useFavorites } from '@/hooks/useFavorites';
import { useLastRead } from '@/hooks/useLastRead';
import Svg, { Circle, Polygon } from 'react-native-svg';
import type { ThemeColors } from '@/contexts/ThemeContext';

// ─── Types ────────────────────────────────────────────────────────────────────
type TabId = 'sureler' | 'tematik' | 'favoriler';
type ThemeCategory =
  | 'tumu'
  | 'sabir'
  | 'sukur'
  | 'umut'
  | 'rahmet'
  | 'genel'
  | 'dua'
  | 'mujtde'
  | 'kissalar';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'sureler', label: 'Sureler', icon: 'book' },
  { id: 'tematik', label: 'Tematik', icon: 'grid' },
  { id: 'favoriler', label: 'Favorilerim', icon: 'heart' },
];

const THEME_CATEGORIES: {
  id: ThemeCategory;
  label: string;
  emoji: string;
  color: string;
}[] = [
  { id: 'tumu', label: 'Tümü', emoji: '📖', color: '#1B6B4A' },
  { id: 'sabir', label: 'Sabır', emoji: '💪', color: '#2C5364' },
  { id: 'sukur', label: 'Şükür', emoji: '🙏', color: '#C9A84C' },
  { id: 'umut', label: 'Umut', emoji: '🌟', color: '#6B48C8' },
  { id: 'rahmet', label: 'Rahmet', emoji: '💚', color: '#1B6B4A' },
  { id: 'dua', label: 'Dua Ayetleri', emoji: '🤲', color: '#5C4033' },
  { id: 'mujtde', label: 'Müjde', emoji: '✨', color: '#3A7BD5' },
  { id: 'kissalar', label: 'Kıssalar', emoji: '📜', color: '#8B5E3C' },
  { id: 'genel', label: 'Genel', emoji: '🕌', color: '#555' },
];

const QUICK_ACCESS_GROUPS = [
  { label: '1-20', start: 1 },
  { label: '21-40', start: 21 },
  { label: '41-60', start: 41 },
  { label: '61-80', start: 61 },
  { label: '81-100', start: 81 },
  { label: '101-114', start: 101 },
];

function getTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 60) return `${minutes} dk önce`;
  if (hours < 24) return `${hours} sa önce`;
  return `${days} gün önce`;
}

// ─── Memoised sub-components (defined at module level → stable identity) ──────

const OctagonBadge = ({ number, color }: { number: number; color: string }) => (
  <View style={styles.octagonContainer}>
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Polygon
        points="13,2 31,2 42,13 42,31 31,42 13,42 2,31 2,13"
        fill={color}
      />
    </Svg>
    <View style={StyleSheet.absoluteFill as object} pointerEvents="none">
      <View style={styles.octagonTextContainer}>
        <Text style={styles.octagonText}>{number}</Text>
      </View>
    </View>
  </View>
);

const SurahCard = React.memo(function SurahCard({
  surah,
  C,
  isLastRead,
  onPress,
}: {
  surah: SurahInfo;
  C: ThemeColors;
  isLastRead: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.surahCard,
        { backgroundColor: C.card, borderColor: isLastRead ? C.primary : C.border },
        isLastRead && { borderWidth: 1.5 },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <OctagonBadge number={surah.number} color={C.primary} />
      <View style={styles.surahCardMid}>
        <Text style={[styles.surahCardTurkish, { color: C.text }]}>{surah.turkishName}</Text>
        <Text style={[styles.surahCardMeaning, { color: C.textMuted }]}>{surah.meaning}</Text>
        <View style={styles.surahCardMeta}>
          <View style={[styles.metaBadge, { backgroundColor: C.primaryBg }]}>
            <Text style={[styles.metaBadgeText, { color: C.primary }]}>{surah.verseCount} Ayet</Text>
          </View>
          <View style={[styles.metaBadge, { backgroundColor: `${C.gold}22` }]}>
            <Text style={[styles.metaBadgeText, { color: C.goldDark }]}>{surah.revelationPlace}</Text>
          </View>
          {isLastRead && (
            <View style={[styles.metaBadge, { backgroundColor: C.primary }]}>
              <Ionicons name="bookmark" size={10} color="#fff" />
              <Text style={[styles.metaBadgeText, { color: '#fff' }]}>Son Okunan</Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.surahCardRight}>
        <Text style={[styles.surahCardArabic, { color: C.text }]}>{surah.arabicName}</Text>
        <Ionicons name="chevron-forward" size={16} color={C.textMuted} style={{ marginTop: 6 }} />
      </View>
    </TouchableOpacity>
  );
});

const ThemeVerseCard = React.memo(function ThemeVerseCard({
  verse,
  C,
  idx,
}: {
  verse: QuranVerse;
  C: ThemeColors;
  idx: number;
}) {
  const colorPairs: [string, string][] = [
    [C.primary, C.primaryDark],
    ['#2C5364', '#1A3A48'],
    ['#5C4033', '#3E2A24'],
    ['#6B48C8', '#4A3090'],
    ['#3A7BD5', '#2A5BAA'],
    [C.primaryDark, '#0D2820'],
  ];
  const [bg] = colorPairs[idx % colorPairs.length];

  const handleShare = async () => {
    await Share.share({
      message: `"${verse.turkish}"\n\n${verse.arabic}\n\n📖 ${verse.surah} Suresi, ${verse.ayah}. Ayet\n\n#Kuran #İslam`,
    }).catch(() => {});
  };

  return (
    <View style={[styles.themeVerseCard, { backgroundColor: bg }]}>
      <Svg style={StyleSheet.absoluteFillObject as object} width="100%" height="100%" opacity={0.07}>
        <Circle cx="10%" cy="10%" r="60" stroke="#fff" strokeWidth="0.5" fill="none" />
        <Circle cx="90%" cy="90%" r="80" stroke="#fff" strokeWidth="0.5" fill="none" />
      </Svg>
      <View style={styles.verseNumBadge}>
        <Text style={styles.verseNumBadgeText}>
          {verse.surah} • {verse.ayah}. Ayet
        </Text>
      </View>
      <Text style={styles.themeArabic}>{verse.arabic}</Text>

      {/* Latin okunuşu (pronunciation) */}
      {verse.pronunciation && (
        <Text style={styles.themePronunciation}>{verse.pronunciation}</Text>
      )}

      <View style={styles.verseDivider} />
      <Text style={styles.themeTurkish}>{`"${verse.turkish}"`}</Text>
      <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
        <Ionicons name="share-outline" size={16} color="#fff" />
        <Text style={styles.shareBtnText}>Paylaş</Text>
      </TouchableOpacity>
    </View>
  );
});

// ─── Tevafuk Modal ─────────────────────────────────────────────────────────────
const TevafukModal = React.memo(function TevafukModal({
  visible,
  verse,
  onClose,
  onNew,
  C,
}: {
  visible: boolean;
  verse: QuranVerse | null;
  onClose: () => void;
  onNew: () => void;
  C: ThemeColors;
}) {
  const handleShare = async () => {
    if (!verse) return;
    await Share.share({
      message: `"${verse.turkish}"\n\n${verse.arabic}\n\n📖 ${verse.surah} Suresi, ${verse.ayah}. Ayet\n\n#Kuran #İslam #Tevafuk`,
    }).catch(() => {});
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: C.card }]}>
          <View style={styles.modalHandle} />
          <Text style={[styles.modalTitle, { color: C.text }]}>🎯 Tevafuk Ayeti</Text>
          <Text style={[styles.modalSubtitle, { color: C.textMuted }]}>Bugün için size özel bir ayet</Text>
          {verse && (
            <View style={[styles.tevafukCard, { backgroundColor: C.primary }]}>
              <Svg style={StyleSheet.absoluteFillObject as object} width="100%" height="100%" opacity={0.08}>
                <Circle cx="15%" cy="15%" r="70" stroke="#fff" strokeWidth="0.5" fill="none" />
                <Circle cx="85%" cy="85%" r="90" stroke="#fff" strokeWidth="0.5" fill="none" />
              </Svg>
              <Text style={styles.tevafukRef}>{verse.surah} Suresi • {verse.ayah}. Ayet</Text>
              <Text style={styles.tevafukArabic}>{verse.arabic}</Text>

              {verse.pronunciation && (
                <Text style={styles.tevafukPronunciation}>{verse.pronunciation}</Text>
              )}

              <View style={styles.verseDivider} />
              <Text style={styles.tevafukTurkish}>{`"${verse.turkish}"`}</Text>
            </View>
          )}
          <View style={styles.modalActions}>
            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: C.primaryBg }]} onPress={onNew}>
              <Ionicons name="shuffle" size={18} color={C.primary} />
              <Text style={[styles.modalBtnText, { color: C.primary }]}>Yenisi</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: C.primary }]} onPress={handleShare}>
              <Ionicons name="share-outline" size={18} color="#fff" />
              <Text style={[styles.modalBtnText, { color: '#fff' }]}>Paylaş</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.modalClose} onPress={onClose}>
            <Text style={[styles.modalCloseText, { color: C.textMuted }]}>Kapat</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
});

// ─── Main Screen ───────────────────────────────────────────────────────────────
export default function AyetDiscoveryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();

  const [activeTab, setActiveTab] = useState<TabId>('sureler');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ThemeCategory>('tumu');
  const [tevafukVisible, setTevafukVisible] = useState(false);
  const [tevafukVerse, setTevafukVerse] = useState<QuranVerse | null>(null);

  const surahListRef = useRef<FlatList<SurahInfo>>(null);
  const { favorites, toggleFavorite } = useFavorites();
  const { lastRead } = useLastRead();

  // ── Derived data ────────────────────────────────────────────────────────────
  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.turkishName.toLowerCase().includes(q) ||
        s.arabicName.includes(q) ||
        s.meaning.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [searchQuery]);

  const thematicVerses = useMemo(() => {
    const sorted = [...QURAN_VERSES].sort((a, b) =>
      a.surahNumber !== b.surahNumber ? a.surahNumber - b.surahNumber : a.ayah - b.ayah
    );
    if (selectedCategory === 'tumu') return sorted;
    return sorted.filter((v) => v.category === selectedCategory);
  }, [selectedCategory]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleTevafuk = useCallback(() => {
    setTevafukVerse(QURAN_VERSES[Math.floor(Math.random() * QURAN_VERSES.length)]);
    setTevafukVisible(true);
  }, []);

  const handleNewTevafuk = useCallback(() => {
    setTevafukVerse(QURAN_VERSES[Math.floor(Math.random() * QURAN_VERSES.length)]);
  }, []);

  const handleQuickAccess = useCallback(
    (start: number) => {
      const idx = filteredSurahs.findIndex((s) => s.number >= start);
      if (idx >= 0 && surahListRef.current) {
        surahListRef.current.scrollToIndex({ index: idx, animated: true, viewPosition: 0 });
      }
    },
    [filteredSurahs]
  );

  const navigateToSurah = useCallback(
    (surahNumber: number) => router.push(`/tools/surah/${surahNumber}` as never),
    [router]
  );

  const renderSurahItem = useCallback(
    ({ item }: { item: SurahInfo }) => (
      <SurahCard
        surah={item}
        C={C}
        isLastRead={lastRead?.surahNumber === item.number}
        onPress={() => navigateToSurah(item.number)}
      />
    ),
    [C, lastRead, navigateToSurah]
  );

  const renderThemeItem = useCallback(
    ({ item, index }: { item: QuranVerse; index: number }) => (
      <ThemeVerseCard verse={item} C={C} idx={index} />
    ),
    [C]
  );

  const renderFavoriteItem = useCallback(
    ({ item }: { item: (typeof favorites)[0] }) => (
      <View style={[styles.favoriteCard, { backgroundColor: C.card, borderColor: C.border }]}>
        <View style={styles.favoriteHeader}>
          <View style={[styles.favoriteSurahBadge, { backgroundColor: C.primaryBg }]}>
            <Text style={[styles.favoriteSurahText, { color: C.primary }]}>
              {item.surahName} • {item.verseNumber}. Ayet
            </Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              toggleFavorite({
                surahNumber: item.surahNumber,
                surahName: item.surahName,
                verseNumber: item.verseNumber,
                arabic: item.arabic,
                turkish: item.turkish,
              })
            }
          >
            <Ionicons name="heart" size={20} color="#E53E3E" />
          </TouchableOpacity>
        </View>
        <Text style={[styles.favoriteArabic, { color: C.text }]}>{item.arabic}</Text>
        <Text style={[styles.favoriteTurkish, { color: C.textMuted }]}>{`"${item.turkish}"`}</Text>
        <Text style={[styles.favoriteMeta, { color: C.textMuted }]}>{getTimeAgo(item.savedAt)} kaydedildi</Text>
      </View>
    ),
    [C, toggleFavorite]
  );

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={{ height: insets.top }} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: C.card }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: C.text }]}>Kur&apos;an Kütüphanesi</Text>
          <Text style={[styles.headerSub, { color: C.textMuted }]}>114 Sure • 6236 Ayet</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* ── Arabic banner ── */}
      <View style={[styles.arabicBanner, { backgroundColor: C.primaryBg }]}>
        <Text style={[styles.arabicBannerText, { color: C.gold }]}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
      </View>

      {/* ── Tab Bar ── */}
      <View style={[styles.tabBar, { backgroundColor: C.card, borderColor: C.border }]}>
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabItem, active && { borderBottomColor: C.primary, borderBottomWidth: 2 }]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Ionicons
                name={active ? (tab.icon as never) : (`${tab.icon}-outline` as never)}
                size={18}
                color={active ? C.primary : C.textMuted}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? C.primary : C.textMuted },
                  active && { fontWeight: '700' },
                ]}
              >
                {tab.label}
              </Text>
              {tab.id === 'favoriler' && favorites.length > 0 && (
                <View style={[styles.favBadge, { backgroundColor: '#E53E3E' }]}>
                  <Text style={styles.favBadgeText}>{favorites.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ════════════════════════════════════════════════
          SURELER TAB — inline, no nested component
          ════════════════════════════════════════════════ */}
      {activeTab === 'sureler' && (
        <View style={{ flex: 1 }}>
          {/* Search — stable TextInput, never unmounted */}
          <View style={[styles.searchBar, { backgroundColor: C.card, borderColor: C.border }]}>
            <Ionicons name="search-outline" size={18} color={C.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: C.text }]}
              placeholder="Sure adı veya numarası ara..."
              placeholderTextColor={C.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={C.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Access */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickAccessRow}
            style={styles.quickAccessScroll}
          >
            {QUICK_ACCESS_GROUPS.map((g) => (
              <TouchableOpacity
                key={g.label}
                style={[styles.quickAccessChip, { backgroundColor: C.card, borderColor: C.border }]}
                onPress={() => handleQuickAccess(g.start)}
              >
                <Text style={[styles.quickAccessText, { color: C.text }]}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Last Read Banner */}
          {lastRead && (
            <TouchableOpacity
              style={[styles.lastReadBanner, { backgroundColor: C.primaryBg, borderColor: C.primary }]}
              onPress={() => navigateToSurah(lastRead.surahNumber)}
            >
              <View style={styles.lastReadLeft}>
                <Ionicons name="bookmark" size={18} color={C.primary} />
                <View style={{ marginLeft: 10 }}>
                  <Text style={[styles.lastReadLabel, { color: C.primary }]}>Kaldığınız Yer</Text>
                  <Text style={[styles.lastReadTitle, { color: C.text }]}>
                    {lastRead.surahName} • {lastRead.verseNumber}. Ayet
                  </Text>
                </View>
              </View>
              <View style={styles.lastReadRight}>
                <Text style={[styles.lastReadTime, { color: C.textMuted }]}>{getTimeAgo(lastRead.readAt)}</Text>
                <Ionicons name="chevron-forward" size={16} color={C.primary} />
              </View>
            </TouchableOpacity>
          )}

          {/* Count + Tevafuk */}
          <View style={styles.resultsRow}>
            <Text style={[styles.resultsText, { color: C.textMuted }]}>
              {filteredSurahs.length} sure • 6236 ayet
            </Text>
            <TouchableOpacity style={[styles.tevafukBtn, { backgroundColor: C.primary }]} onPress={handleTevafuk}>
              <Ionicons name="shuffle" size={14} color="#fff" />
              <Text style={styles.tevafukBtnText}>Tevafuk</Text>
            </TouchableOpacity>
          </View>

          {/* Surah List */}
          <FlatList
            ref={surahListRef}
            data={filteredSurahs}
            keyExtractor={(item) => String(item.number)}
            renderItem={renderSurahItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listPad}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            initialNumToRender={15}
            maxToRenderPerBatch={15}
            windowSize={10}
            onScrollToIndexFailed={() => {}}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="search-outline" size={48} color={C.textMuted} />
                <Text style={[styles.emptyTitle, { color: C.text }]}>Sure bulunamadı</Text>
                <Text style={[styles.emptySubtitle, { color: C.textMuted }]}>
                  Arama kriterinizle eşleşen sure yok.
                </Text>
              </View>
            }
          />
        </View>
      )}

      {/* ════════════════════════════════════════════════
          TEMATİK TAB
          ════════════════════════════════════════════════ */}
      {activeTab === 'tematik' && (
        <View style={{ flex: 1 }}>
          {/* Category chips — fixed height, no stretching */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
            style={styles.categoryScroll}
          >
            {THEME_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    { backgroundColor: active ? cat.color : C.card, borderColor: active ? cat.color : C.border },
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                >
                  <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                  <Text style={[styles.categoryLabel, { color: active ? '#fff' : C.text }, active && { fontWeight: '700' }]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.tematikCountRow}>
            <Text style={[styles.resultsText, { color: C.textMuted }]}>{thematicVerses.length} ayet</Text>
            <TouchableOpacity style={[styles.tevafukBtn, { backgroundColor: C.primary }]} onPress={handleTevafuk}>
              <Ionicons name="shuffle" size={14} color="#fff" />
              <Text style={styles.tevafukBtnText}>Tevafuk</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={thematicVerses}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderThemeItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listPad}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            initialNumToRender={8}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={{ fontSize: 40 }}>📖</Text>
                <Text style={[styles.emptyTitle, { color: C.text }]}>Bu kategoride ayet yok</Text>
              </View>
            }
          />
        </View>
      )}

      {/* ════════════════════════════════════════════════
          FAVORİLER TAB
          ════════════════════════════════════════════════ */}
      {activeTab === 'favoriler' && (
        <View style={{ flex: 1 }}>
          {favorites.length === 0 ? (
            <View style={styles.emptyFavState}>
              <Ionicons name="heart-outline" size={60} color={C.textMuted} />
              <Text style={[styles.emptyTitle, { color: C.text }]}>Henüz favori yok</Text>
              <Text style={[styles.emptySubtitle, { color: C.textMuted }]}>
                Sure okurken kalp ikonuna tıklayarak{'\n'}ayetleri buraya kaydedin.
              </Text>
              <TouchableOpacity
                style={[styles.goReadBtn, { backgroundColor: C.primary }]}
                onPress={() => setActiveTab('sureler')}
              >
                <Text style={styles.goReadBtnText}>Okumaya Başla</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={favorites}
              keyExtractor={(item) => `${item.surahNumber}-${item.verseNumber}`}
              renderItem={renderFavoriteItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listPad}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            />
          )}
        </View>
      )}

      {/* ── Tevafuk Modal ── */}
      <TevafukModal
        visible={tevafukVisible}
        verse={tevafukVerse}
        onClose={() => setTevafukVisible(false)}
        onNew={handleNewTevafuk}
        C={C}
      />
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 19, fontWeight: '800' },
  headerSub: { fontSize: 11, marginTop: 1 },

  arabicBanner: { marginHorizontal: 20, borderRadius: 12, paddingVertical: 10, alignItems: 'center', marginBottom: 8 },
  arabicBannerText: { fontSize: 17, fontWeight: '600' },

  tabBar: { flexDirection: 'row', borderBottomWidth: 1 },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabLabel: { fontSize: 12.5, fontWeight: '500' },
  favBadge: { borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1, minWidth: 16, alignItems: 'center' },
  favBadgeText: { fontSize: 9, color: '#fff', fontWeight: '700' },

  // ── Search ──
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 6,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    ...Shadow.sm,
  },
  searchInput: { flex: 1, fontSize: 14 },

  // ── Quick Access ──
  quickAccessScroll: { flexGrow: 0, flexShrink: 0 },
  quickAccessRow: { paddingHorizontal: 16, paddingVertical: 6, gap: 8, alignItems: 'center' },
  quickAccessChip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAccessText: { fontSize: 12.5, fontWeight: '600' },

  // ── Last Read ──
  lastReadBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  lastReadLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  lastReadRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lastReadLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  lastReadTitle: { fontSize: 14, fontWeight: '700', marginTop: 1 },
  lastReadTime: { fontSize: 11 },

  // ── Results Row ──
  resultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  resultsText: { fontSize: 12 },
  tevafukBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  tevafukBtnText: { fontSize: 12, color: '#fff', fontWeight: '700' },

  // ── Surah Card ──
  surahCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    ...Shadow.sm,
  },
  octagonContainer: { width: 44, height: 44, position: 'relative', marginRight: 12, flexShrink: 0 },
  octagonTextContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  octagonText: { fontSize: 14, fontWeight: '800', color: '#fff' },
  surahCardMid: { flex: 1 },
  surahCardTurkish: { fontSize: 15, fontWeight: '700' },
  surahCardMeaning: { fontSize: 11.5, marginTop: 1 },
  surahCardMeta: { flexDirection: 'row', gap: 6, marginTop: 5, flexWrap: 'wrap' },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  metaBadgeText: { fontSize: 10, fontWeight: '600' },
  surahCardRight: { alignItems: 'flex-end', marginLeft: 8 },
  surahCardArabic: { fontSize: 16, fontWeight: '600', textAlign: 'right' },

  // ── Category Chips — fixed height to avoid stretching ──
  categoryScroll: { flexGrow: 0, flexShrink: 0 },
  categoryRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  categoryChip: {
    height: 36,                    // ← explicit height
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',           // ← prevents vertical stretch
    gap: 5,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  categoryEmoji: { fontSize: 13 },
  categoryLabel: { fontSize: 12.5, fontWeight: '500' },
  tematikCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 4,
  },

  // ── Thematic Verse Card ──
  themeVerseCard: {
    borderRadius: 20,
    padding: 20,
    overflow: 'hidden',
    marginHorizontal: 16,
    ...Shadow.md,
  },
  verseNumBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 14,
  },
  verseNumBadgeText: { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  themeArabic: { fontSize: 22, fontWeight: '600', textAlign: 'right', lineHeight: 36, color: '#F8E8A0', marginBottom: 4 },
  themePronunciation: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontStyle: 'italic', textAlign: 'right', marginBottom: 12 },
  verseDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 12 },
  themeTurkish: { fontSize: 14.5, color: '#fff', lineHeight: 23, fontStyle: 'italic', marginBottom: 14 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  shareBtnText: { fontSize: 12, color: '#fff', fontWeight: '600' },

  // ── Favourite Card ──
  favoriteCard: { marginHorizontal: 16, borderRadius: 16, padding: 14, borderWidth: 1, ...Shadow.sm },
  favoriteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  favoriteSurahBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  favoriteSurahText: { fontSize: 11, fontWeight: '700' },
  favoriteArabic: { fontSize: 17, fontWeight: '600', textAlign: 'right', lineHeight: 28, marginBottom: 8 },
  favoriteTurkish: { fontSize: 13.5, lineHeight: 21, fontStyle: 'italic', marginBottom: 6 },
  favoriteMeta: { fontSize: 11 },

  // ── Empty / Padding ──
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyFavState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
  emptySubtitle: { fontSize: 13.5, textAlign: 'center', lineHeight: 21 },
  goReadBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20 },
  goReadBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  listPad: { paddingBottom: 30, paddingTop: 4 },

  // ── Tevafuk Modal ──
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#ccc', alignSelf: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  modalSubtitle: { fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 18 },
  tevafukCard: { borderRadius: 20, padding: 20, overflow: 'hidden', marginBottom: 20 },
  tevafukRef: { fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: '600', marginBottom: 12 },
  tevafukArabic: { fontSize: 20, color: '#F8E8A0', fontWeight: '600', textAlign: 'right', lineHeight: 32, marginBottom: 4 },
  tevafukPronunciation: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontStyle: 'italic', textAlign: 'right', marginBottom: 12 },
  tevafukTurkish: { fontSize: 14, color: '#fff', lineHeight: 22, fontStyle: 'italic' },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 16 },
  modalBtnText: { fontSize: 15, fontWeight: '700' },
  modalClose: { alignItems: 'center', marginTop: 14 },
  modalCloseText: { fontSize: 14 },
});
