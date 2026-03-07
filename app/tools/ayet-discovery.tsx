import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SectionList,
  FlatList,
  Share,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { QURAN_VERSES, QuranVerse } from '@/constants/islamicData';
import Svg, { Circle, Path } from 'react-native-svg';
import type { ThemeColors } from '@/contexts/ThemeContext';


type Category = 'tumu' | 'sabir' | 'sukur' | 'umut' | 'rahmet' | 'genel';

const CATEGORIES: { id: Category; label: string; emoji: string }[] = [
  { id: 'tumu', label: 'Tümü', emoji: '📖' },
  { id: 'sabir', label: 'Sabır', emoji: '💪' },
  { id: 'sukur', label: 'Şükür', emoji: '🙏' },
  { id: 'umut', label: 'Umut', emoji: '🌟' },
  { id: 'rahmet', label: 'Rahmet', emoji: '💚' },
  { id: 'genel', label: 'Genel', emoji: '✨' },
];

function getCardColors(C: ThemeColors): string[][] {
  return [
    [C.primary, C.primaryDark],
    [C.primaryDark, '#0D2820'],
    ['#2C5364', '#1A3A48'],
    ['#5C4033', '#3E2A24'],
    ['#6B48C8', '#4A3090'],
    ['#3A7BD5', '#2A5BAA'],
  ];
}

// Sort all verses by Surah number then Ayah number (Quranic order)
const SORTED_VERSES = [...QURAN_VERSES].sort((a, b) => {
  if (a.surahNumber !== b.surahNumber) return a.surahNumber - b.surahNumber;
  return a.ayah - b.ayah;
});

interface SurahSection {
  title: string;
  surahNumber: number;
  data: QuranVerse[];
}

function groupVersesBySurah(verses: QuranVerse[]): SurahSection[] {
  const map = new Map<number, SurahSection>();
  for (const verse of verses) {
    if (!map.has(verse.surahNumber)) {
      map.set(verse.surahNumber, {
        title: verse.surah,
        surahNumber: verse.surahNumber,
        data: [],
      });
    }
    map.get(verse.surahNumber)!.data.push(verse);
  }
  return Array.from(map.values()).sort((a, b) => a.surahNumber - b.surahNumber);
}

const AyetCard = React.memo(function AyetCard({ verse, colorIndex, C }: { verse: QuranVerse; colorIndex: number; C: ThemeColors }) {
  const cardColors = getCardColors(C);
  const colors = cardColors[colorIndex % cardColors.length];

  const handleShare = async () => {
    try {
      await Share.share({
        message: `"${verse.turkish}"\n\n${verse.arabic}\n\n📖 ${verse.surah} Suresi, ${verse.ayah}. Ayet\n\n#Quran #İslam #Islamimate`,
      });
    } catch {}
  };

  return (
    <View style={[styles.ayetCard, { backgroundColor: colors[0] }]}>
      {/* Decorative pattern */}
      <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%" opacity={0.08}>
        <Circle cx="10%" cy="10%" r="60" stroke="#fff" strokeWidth="0.5" fill="none" />
        <Circle cx="90%" cy="90%" r="80" stroke="#fff" strokeWidth="0.5" fill="none" />
        <Circle cx="90%" cy="90%" r="50" stroke="#fff" strokeWidth="0.5" fill="none" />
      </Svg>

      <View style={styles.ayetCardBadge}>
        <Text style={styles.ayetCardBadgeText}>{verse.ayah}. Ayet</Text>
      </View>
      <Text style={[styles.arabicText, { color: C.goldLight }]}>{verse.arabic}</Text>
      <View style={styles.dividerLine} />
      <Text style={styles.turkishText}>{`"${verse.turkish}"`}</Text>

      <View style={styles.ayetCardFooter}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>
            {CATEGORIES.find((c) => c.id === verse.category)?.emoji}{' '}
            {CATEGORIES.find((c) => c.id === verse.category)?.label}
          </Text>
        </View>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <Ionicons name="share-outline" size={18} color="#fff" />
          <Text style={styles.shareBtnText}>Paylaş</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const SurahHeader = React.memo(function SurahHeader({ section, totalVerses, C }: { section: SurahSection; totalVerses: number; C: ThemeColors }) {
  return (
    <View style={[styles.surahHeader, { backgroundColor: C.card, borderColor: C.border }]}>
      <View style={styles.surahHeaderLeft}>
        <View style={[styles.surahNumberBadge, { backgroundColor: C.primary }]}>
          <Text style={styles.surahNumberText}>{section.surahNumber}</Text>
        </View>
        <View style={styles.surahHeaderTitles}>
          <Text style={[styles.surahHeaderTitle, { color: C.text }]}>{section.title} Suresi</Text>
          <Text style={[styles.surahHeaderSubtitle, { color: C.textMuted }]}>
            {section.data.length} ayet
          </Text>
        </View>
      </View>
      <View style={styles.surahHeaderDecor}>
        <Svg width="32" height="32" viewBox="0 0 32 32">
          <Path
            d="M16 2 L18.5 11 L28 11 L20.5 17 L23 26 L16 21 L9 26 L11.5 17 L4 11 L13.5 11 Z"
            fill={`${C.primary}30`}
            stroke={C.primary}
            strokeWidth="1"
          />
        </Svg>
      </View>
    </View>
  );
});

export default function AyetDiscoveryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<Category>('tumu');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredVerses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SORTED_VERSES.filter((v) => {
      const matchesCategory = selectedCategory === 'tumu' || v.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        v.turkish.toLowerCase().includes(query) ||
        v.surah.toLowerCase().includes(query) ||
        v.arabic.includes(query) ||
        `${v.surahNumber}:${v.ayah}`.includes(query)
      );
    });
  }, [selectedCategory, searchQuery]);

  const sections = useMemo(() => groupVersesBySurah(filteredVerses), [filteredVerses]);

  // Global color index so each card across all sections gets a unique color cycle
  const cardColorIndexMap = useMemo(() => {
    const map = new Map<number, number>();
    let idx = 0;
    for (const verse of filteredVerses) {
      map.set(verse.id, idx++);
    }
    return map;
  }, [filteredVerses]);

  return (
    <View style={[styles.container, { backgroundColor: C.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.card }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Ayet Keşfi</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchBar, { backgroundColor: C.card, borderColor: C.border }]}>
          <Ionicons name="search-outline" size={18} color={C.textMuted} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: C.text }]}
            placeholder="Ayet veya sure ara..."
            placeholderTextColor={C.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={18} color={C.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Filter */}
      <FlatList
        horizontal
        style={styles.categoryList}
        data={CATEGORIES}
        keyExtractor={(c) => c.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.categoryChip,
              { backgroundColor: C.card, borderColor: C.border },
              selectedCategory === item.id && { backgroundColor: C.primary, borderColor: C.primary },
            ]}
            onPress={() => setSelectedCategory(item.id)}
          >
            <Text style={styles.categoryEmoji}>{item.emoji}</Text>
            <Text style={[
              styles.categoryLabel,
              { color: C.text },
              selectedCategory === item.id && styles.categoryLabelActive,
            ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Results count */}
      <View style={styles.resultsRow}>
        <Text style={[styles.resultsText, { color: C.textMuted }]}>
          {filteredVerses.length} ayet • {sections.length} sure
        </Text>
        <Text style={[styles.orderNote, { color: C.primary, backgroundColor: `${C.primary}18` }]}>Kur&apos;an sırasına göre</Text>
      </View>

      {/* Sectioned Verse List */}
      <SectionList
        style={styles.sectionList}
        sections={sections}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[styles.listContent, sections.length === 0 && styles.emptyList]}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <SurahHeader section={section} totalVerses={section.data.length} C={C} />
        )}
        renderItem={({ item }) => (
          <AyetCard verse={item} colorIndex={cardColorIndexMap.get(item.id) ?? 0} C={C} />
        )}
        SectionSeparatorComponent={() => <View style={styles.sectionSeparator} />}
        ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color={C.textMuted} />
            <Text style={[styles.emptyTitle, { color: C.text }]}>Sonuç bulunamadı</Text>
            <Text style={[styles.emptySubtitle, { color: C.textMuted }]}>
              &quot;{searchQuery}&quot; için ayet bulunamadı.{'\n'}Farklı bir kelime deneyin.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  searchContainer: { paddingHorizontal: 20, paddingBottom: 4 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    ...Shadow.sm,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  clearBtn: { padding: 2 },
  categoryList: { flexGrow: 0, flexShrink: 0 },
  categoryScroll: { paddingHorizontal: 20, paddingVertical: 10, gap: 8, alignItems: 'center' },
  categoryChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  categoryEmoji: { fontSize: 14 },
  categoryLabel: { fontSize: 13, fontWeight: '500' },
  categoryLabelActive: { color: '#fff', fontWeight: '700' },
  resultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  resultsText: { fontSize: 12, fontWeight: '500' },
  orderNote: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  sectionList: { flex: 1 },
  listContent: { paddingBottom: 30 },
  emptyList: { flex: 1 },

  // Surah Section Header
  surahHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 16,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  surahHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  surahNumberBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  surahNumberText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  surahHeaderTitles: { gap: 3 },
  surahHeaderTitle: { fontSize: 18, fontWeight: '800', letterSpacing: 0.2 },
  surahHeaderSubtitle: { fontSize: 12, fontWeight: '500' },
  surahHeaderDecor: { opacity: 0.7 },

  // Separators
  sectionSeparator: { height: 0 },
  itemSeparator: { height: 12 },

  // Verse Cards
  ayetCard: { borderRadius: 20, padding: 20, overflow: 'hidden', marginHorizontal: 20, ...Shadow.md },
  ayetCardBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 14 },
  ayetCardBadgeText: { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  arabicText: { fontSize: 22, fontWeight: '600', textAlign: 'right', lineHeight: 36, marginBottom: 14 },
  dividerLine: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 14 },
  turkishText: { fontSize: 15, color: '#fff', lineHeight: 24, fontStyle: 'italic', marginBottom: 16 },
  ayetCardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryBadge: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  categoryBadgeText: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  shareBtnText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
