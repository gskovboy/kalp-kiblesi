import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Share,
  Modal,
  ViewToken,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { SURAHS } from '@/constants/quranSurahs';
import { fetchSurahVerses, ParsedVerse } from '@/services/quranService';
import { useFavorites } from '@/hooks/useFavorites';
import { useLastRead } from '@/hooks/useLastRead';
import Svg, { Circle, Path } from 'react-native-svg';

// ─── Verse Seal (Quranic ornamental badge) ───────────────────────────────────
const VerseSeal = ({ number, color }: { number: number; color: string }) => (
  <View style={styles.sealContainer}>
    <Svg width={38} height={38} viewBox="0 0 38 38">
      {/* Outer star/diamond decoration */}
      <Path
        d="M19 2 L22 11 L31.5 8 L26 16.5 L35 19 L26 21.5 L31.5 29 L22 26.5 L19 36 L16 26.5 L6.5 29 L12 21.5 L3 19 L12 16.5 L6.5 8 L16 11 Z"
        fill={`${color}20`}
        stroke={color}
        strokeWidth="1"
      />
      {/* Inner circle */}
      <Circle cx="19" cy="19" r="9" fill={color} />
    </Svg>
    <View style={StyleSheet.absoluteFill as object} pointerEvents="none">
      <View style={styles.sealTextContainer}>
        <Text style={styles.sealText}>{number}</Text>
      </View>
    </View>
  </View>
);

// ─── Verse Card ───────────────────────────────────────────────────────────────
const VerseCard = React.memo(function VerseCard({
  verse,
  surahNumber,
  surahName,
  isFav,
  isLastRead,
  primaryColor,
  goldColor,
  onToggleFav,
  onLongPress,
}: {
  verse: ParsedVerse;
  surahNumber: number;
  surahName: string;
  isFav: boolean;
  isLastRead: boolean;
  primaryColor: string;
  goldColor: string;
  onToggleFav: () => void;
  onLongPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.verseCard, isLastRead && { borderColor: primaryColor, borderWidth: 1.5 }]}
      onLongPress={onLongPress}
      activeOpacity={0.92}
      delayLongPress={400}
    >
      {/* Verse Header Row */}
      <View style={styles.verseHeader}>
        <VerseSeal number={verse.number} color={primaryColor} />
        {isLastRead && (
          <View style={[styles.lastReadMark, { backgroundColor: `${primaryColor}20` }]}>
            <Ionicons name="bookmark" size={11} color={primaryColor} />
            <Text style={[styles.lastReadMarkText, { color: primaryColor }]}>Son Okunan</Text>
          </View>
        )}
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={styles.heartBtn} onPress={onToggleFav} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={20} color={isFav ? '#E53E3E' : '#999'} />
        </TouchableOpacity>
      </View>

      {/* Arabic Text */}
      <Text style={[styles.arabicText, { color: '#2D2D2D' }]}>{verse.arabic}</Text>

      {/* Pronunciation / Okunuş */}
      {verse.pronunciation && (
        <Text style={styles.pronunciationText}>{verse.pronunciation}</Text>
      )}

      {/* Ornamental Divider */}
      <View style={styles.ornamentDivider}>
        <View style={[styles.dividerLine, { backgroundColor: `${goldColor}40` }]} />
        <Svg width={16} height={10} viewBox="0 0 16 10" style={{ marginHorizontal: 8 }}>
          <Path
            d="M8 0 L10 4 L15 4 L11 6.5 L12.5 10 L8 7.5 L3.5 10 L5 6.5 L1 4 L6 4 Z"
            fill={goldColor}
          />
        </Svg>
        <View style={[styles.dividerLine, { backgroundColor: `${goldColor}40` }]} />
      </View>

      {/* Turkish Translation */}
      <Text style={styles.turkishText}>{verse.turkish}</Text>

      {/* Long-press hint */}
      <Text style={styles.longPressHint}>Uzun bas → paylaş</Text>
    </TouchableOpacity>
  );
});

// ─── Share Modal ──────────────────────────────────────────────────────────────
function ShareModal({
  visible,
  verse,
  surahName,
  onClose,
}: {
  visible: boolean;
  verse: ParsedVerse | null;
  surahName: string;
  onClose: () => void;
}) {
  const handleShare = async () => {
    if (!verse) return;
    const msg = `"${verse.turkish}"\n\n${verse.arabic}\n\n📖 ${surahName} Suresi, ${verse.number}. Ayet\n\n#Kuran #İslam #KalpKıblesi`;
    await Share.share({ message: msg }).catch(() => {});
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.shareModalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.shareModalCard}>
          {verse && (
            <>
              <View style={styles.shareCardHeader}>
                <Text style={styles.shareCardRef}>
                  {surahName} Suresi • {verse.number}. Ayet
                </Text>
              </View>
              <Text style={styles.shareCardArabic}>{verse.arabic}</Text>
              <View style={styles.shareCardDivider} />
              <Text style={styles.shareCardTurkish}>{`"${verse.turkish}"`}</Text>
              <Text style={styles.shareCardBrand}>Kalp Kıblesi</Text>
              <TouchableOpacity style={styles.shareCardBtn} onPress={handleShare}>
                <Ionicons name="share-outline" size={18} color="#fff" />
                <Text style={styles.shareCardBtnText}>Paylaş</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function SurahScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();

  const surahNumber = parseInt(id ?? '1', 10);
  const surah = SURAHS.find((s) => s.number === surahNumber);

  const [verses, setVerses] = useState<ParsedVerse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareVerse, setShareVerse] = useState<ParsedVerse | null>(null);

  const { isFavorite, toggleFavorite } = useFavorites();
  const { lastRead, updateLastRead } = useLastRead();

  const listRef = useRef<FlatList<ParsedVerse>>(null);

  // ── Load verses ────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchSurahVerses(surahNumber)
      .then((data) => {
        if (!cancelled) {
          setVerses(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Ayetler yüklenemedi. İnternet bağlantınızı kontrol edin.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [surahNumber]);

  // ── Track last read via viewability ───────────────────────────────────────
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && surah) {
        const firstVisible = viewableItems[0].item as ParsedVerse;
        updateLastRead({
          surahNumber,
          surahName: surah.turkishName,
          verseNumber: firstVisible.number,
        });
      }
    },
    [surahNumber, surah, updateLastRead]
  );

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  // ── Scroll to last read ───────────────────────────────────────────────────
  useEffect(() => {
    if (verses.length > 0 && lastRead?.surahNumber === surahNumber) {
      const idx = verses.findIndex((v) => v.number === lastRead.verseNumber);
      if (idx > 0) {
        setTimeout(() => {
          listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.1 });
        }, 500);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verses]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleToggleFav = useCallback(
    (verse: ParsedVerse) => {
      if (!surah) return;
      toggleFavorite({
        surahNumber,
        surahName: surah.turkishName,
        verseNumber: verse.number,
        arabic: verse.arabic,
        turkish: verse.turkish,
      });
    },
    [surah, surahNumber, toggleFavorite]
  );

  const renderItem = useCallback(
    ({ item }: { item: ParsedVerse }) => (
      <VerseCard
        verse={item}
        surahNumber={surahNumber}
        surahName={surah?.turkishName ?? ''}
        isFav={isFavorite(surahNumber, item.number)}
        isLastRead={
          lastRead?.surahNumber === surahNumber && lastRead?.verseNumber === item.number
        }
        primaryColor={C.primary}
        goldColor={C.gold}
        onToggleFav={() => handleToggleFav(item)}
        onLongPress={() => setShareVerse(item)}
      />
    ),
    [surahNumber, surah, isFavorite, lastRead, C.primary, C.gold, handleToggleFav]
  );

  if (!surah) {
    return (
      <View style={[styles.centered, { backgroundColor: '#FFFBF0', paddingTop: insets.top }]}>
        <Text style={{ color: '#555', fontSize: 16 }}>Sure bulunamadı</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => router.back()}>
          <Text style={styles.retryBtnText}>Geri Dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: `${C.gold}30` }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: 'rgba(255,255,255,0.8)' }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#2D2D2D" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.surahArabicHeader}>{surah.arabicName}</Text>
          <Text style={styles.surahTurkishHeader}>{surah.turkishName} Suresi</Text>
          <Text style={styles.surahMeta}>{surah.meaning}</Text>
        </View>

        <View style={styles.headerRight}>
          <View style={[styles.revBadge, { backgroundColor: surah.revelationPlace === 'Mekke' ? '#FBF4E3' : '#E8F5EE' }]}>
            <Text style={[styles.revBadgeText, { color: surah.revelationPlace === 'Mekke' ? '#A07830' : '#1B6B4A' }]}>
              {surah.revelationPlace}
            </Text>
          </View>
          <Text style={styles.verseCountHeader}>{surah.verseCount} Ayet</Text>
        </View>
      </View>

      {/* Bismillah */}
      {surahNumber !== 1 && surahNumber !== 9 && (
        <View style={styles.bismillah}>
          <Text style={[styles.bismillahText, { color: C.gold }]}>
            بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
          </Text>
        </View>
      )}

      {/* Content */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Ayetler yükleniyor…</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Ionicons name="cloud-offline-outline" size={52} color="#aaa" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: C.primary }]}
            onPress={() => {
              setLoading(true);
              setError(null);
              fetchSurahVerses(surahNumber)
                .then((data) => { setVerses(data); setLoading(false); })
                .catch(() => { setError('Tekrar deneyin.'); setLoading(false); });
            }}
          >
            <Text style={styles.retryBtnText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={verses}
          keyExtractor={(item) => String(item.number)}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 20 }]}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#E8E0D0', marginHorizontal: 20 }} />}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={8}
          onScrollToIndexFailed={() => {}}
          ListFooterComponent={
            <View style={styles.surahEnd}>
              <Svg width={60} height={30} viewBox="0 0 60 30">
                <Path
                  d="M30 2 L33 11 L42 11 L35 17 L38 26 L30 21 L22 26 L25 17 L18 11 L27 11 Z"
                  fill={`${C.gold}80`}
                  stroke={C.gold}
                  strokeWidth="0.8"
                />
              </Svg>
              <Text style={[styles.surahEndText, { color: C.textMuted }]}>
                {surah.turkishName} Suresi sona erdi
              </Text>
              <Text style={[styles.surahEndArabic, { color: C.gold }]}>
                {surah.arabicName}
              </Text>
              {surahNumber < 114 && (
                <TouchableOpacity
                  style={[styles.nextSurahBtn, { backgroundColor: C.primary }]}
                  onPress={() => router.replace(`/tools/surah/${surahNumber + 1}` as never)}
                >
                  <Text style={styles.nextSurahBtnText}>
                    Sonraki: {SURAHS[surahNumber]?.turkishName} →
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      {/* Share Modal */}
      <ShareModal
        visible={shareVerse !== null}
        verse={shareVerse}
        surahName={surah.turkishName}
        onClose={() => setShareVerse(null)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFBF0' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#FFFBF0' },
  loadingText: { fontSize: 14, color: '#888', marginTop: 8 },
  errorText: { fontSize: 14, color: '#888', textAlign: 'center', paddingHorizontal: 40 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    backgroundColor: '#FFFBF0',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E0D0',
  },
  headerCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  surahArabicHeader: { fontSize: 20, fontWeight: '700', color: '#2D2D2D', textAlign: 'center' },
  surahTurkishHeader: { fontSize: 14, fontWeight: '700', color: '#444', marginTop: 2 },
  surahMeta: { fontSize: 11, color: '#888', marginTop: 1 },
  headerRight: { alignItems: 'flex-end', gap: 4 },
  revBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  revBadgeText: { fontSize: 10, fontWeight: '700' },
  verseCountHeader: { fontSize: 11, color: '#888' },

  // Bismillah
  bismillah: {
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E0D0',
    backgroundColor: '#FBF7F0',
  },
  bismillahText: { fontSize: 19, fontWeight: '600' },

  // Verse Card
  listContent: { paddingTop: 0 },
  verseCard: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: 'transparent',
    marginHorizontal: 0,
  },
  verseHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sealContainer: { width: 38, height: 38, position: 'relative', marginRight: 8 },
  sealTextContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sealText: { fontSize: 11, fontWeight: '800', color: '#fff' },
  lastReadMark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginLeft: 6,
  },
  lastReadMarkText: { fontSize: 10, fontWeight: '700' },
  heartBtn: { padding: 4 },

  arabicText: {
    fontSize: 22,
    fontWeight: '500',
    textAlign: 'right',
    lineHeight: 38,
    color: '#2D2D2D',
    marginBottom: 12,
    letterSpacing: 0.5,
  },

  pronunciationText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'right',
    fontStyle: 'italic',
    marginBottom: 12,
    lineHeight: 20,
  },

  ornamentDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dividerLine: { flex: 1, height: 1 },

  turkishText: {
    fontSize: 15,
    color: '#444',
    lineHeight: 24,
    fontStyle: 'italic',
  },

  longPressHint: {
    fontSize: 10,
    color: '#bbb',
    textAlign: 'right',
    marginTop: 8,
  },

  // Retry / Nav
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#1B6B4A',
  },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Surah End
  surahEnd: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  surahEndText: { fontSize: 14 },
  surahEndArabic: { fontSize: 18, fontWeight: '600' },
  nextSurahBtn: { marginTop: 8, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  nextSurahBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Share Modal
  shareModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  shareModalCard: {
    backgroundColor: '#1B6B4A',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    overflow: 'hidden',
  },
  shareCardHeader: { marginBottom: 14 },
  shareCardRef: { fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: '600' },
  shareCardArabic: {
    fontSize: 22,
    color: '#F8E8A0',
    fontWeight: '600',
    textAlign: 'right',
    lineHeight: 36,
    marginBottom: 14,
  },
  shareCardDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 14 },
  shareCardTurkish: { fontSize: 14.5, color: '#fff', lineHeight: 23, fontStyle: 'italic', marginBottom: 16 },
  shareCardBrand: { fontSize: 11, color: 'rgba(255,255,255,0.4)', textAlign: 'center', marginBottom: 14 },
  shareCardBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  shareCardBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
