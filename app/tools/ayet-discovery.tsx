import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadow } from '@/constants/theme';
import { QURAN_VERSES, QuranVerse } from '@/constants/islamicData';
import Svg, { Circle } from 'react-native-svg';


type Category = 'tumu' | 'sabir' | 'sukur' | 'umut' | 'rahmet' | 'genel';

const CATEGORIES: { id: Category; label: string; emoji: string }[] = [
  { id: 'tumu', label: 'Tümü', emoji: '📖' },
  { id: 'sabir', label: 'Sabır', emoji: '💪' },
  { id: 'sukur', label: 'Şükür', emoji: '🙏' },
  { id: 'umut', label: 'Umut', emoji: '🌟' },
  { id: 'rahmet', label: 'Rahmet', emoji: '💚' },
  { id: 'genel', label: 'Genel', emoji: '✨' },
];

const CARD_COLORS = [
  [Colors.primary, Colors.primaryDark],
  [Colors.primaryDark, '#0D2820'],
  ['#2C5364', '#1A3A48'],
  ['#5C4033', '#3E2A24'],
  ['#6B48C8', '#4A3090'],
  ['#3A7BD5', '#2A5BAA'],
];

function AyetCard({ verse, index }: { verse: QuranVerse; index: number }) {
  const colors = CARD_COLORS[index % CARD_COLORS.length];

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
        <Text style={styles.ayetCardBadgeText}>{verse.surah} Suresi • {verse.ayah}. Ayet</Text>
      </View>
      <Text style={styles.arabicText}>{verse.arabic}</Text>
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
}

export default function AyetDiscoveryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<Category>('tumu');

  const filtered = selectedCategory === 'tumu'
    ? QURAN_VERSES
    : QURAN_VERSES.filter((v) => v.category === selectedCategory);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ayet Keşfi</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Category Filter */}
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={(c) => c.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.categoryChip, selectedCategory === item.id && styles.categoryChipActive]}
            onPress={() => setSelectedCategory(item.id)}
          >
            <Text style={styles.categoryEmoji}>{item.emoji}</Text>
            <Text style={[styles.categoryLabel, selectedCategory === item.id && styles.categoryLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Verse Cards */}
      <FlatList
        data={filtered}
        keyExtractor={(v) => v.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => <AyetCard verse={item} index={index} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: Colors.text },
  categoryScroll: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  categoryChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  categoryEmoji: { fontSize: 14 },
  categoryLabel: { fontSize: 13, color: Colors.text, fontWeight: '500' },
  categoryLabelActive: { color: '#fff', fontWeight: '700' },
  listContent: { padding: 20, gap: 16, paddingBottom: 30 },
  ayetCard: { borderRadius: 24, padding: 22, overflow: 'hidden', ...Shadow.md },
  ayetCardBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 14 },
  ayetCardBadgeText: { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  arabicText: { fontSize: 22, color: Colors.goldLight, fontWeight: '600', textAlign: 'right', lineHeight: 36, marginBottom: 14 },
  dividerLine: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 14 },
  turkishText: { fontSize: 15, color: '#fff', lineHeight: 24, fontStyle: 'italic', marginBottom: 16 },
  ayetCardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryBadge: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  categoryBadgeText: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  shareBtnText: { fontSize: 13, color: '#fff', fontWeight: '600' },
});
