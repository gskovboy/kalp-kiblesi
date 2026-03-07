import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Share,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';

const { width } = Dimensions.get('window');
const ITEM_WIDTH = (width - 48) / 2;

interface Wallpaper {
  id: string;
  title: string;
  category: string;
  url: string;
  color: string;
}

const WALLPAPERS: Wallpaper[] = [
  { id: '1', title: 'Kabe Gece', category: 'Kutsal Mekanlar', url: 'https://images.unsplash.com/photo-1619973817258-a80de82f2a01?w=800&q=80', color: '#1B2E4A' },
  { id: '2', title: 'Mescid-i Nabevi', category: 'Kutsal Mekanlar', url: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?w=800&q=80', color: '#2E4A1B' },
  { id: '3', title: 'Mavi Cami', category: 'Camiler', url: 'https://images.unsplash.com/photo-1527149066432-71ad33fb78e5?w=800&q=80', color: '#1B2C4A' },
  { id: '4', title: 'İslami Geometri', category: 'Sanat', url: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=800&q=80', color: '#2E1B4A' },
  { id: '5', title: 'Gün Batımı Cami', category: 'Camiler', url: 'https://images.unsplash.com/photo-1580418827493-f2b22c0a76cb?w=800&q=80', color: '#4A2E1B' },
  { id: '6', title: 'Kuran Sayfası', category: 'Kutsal Kitap', url: 'https://images.unsplash.com/photo-1585449716926-ef9c9d478f87?w=800&q=80', color: '#3A2A1A' },
  { id: '7', title: 'Ramazan Hilali', category: 'Doğa', url: 'https://images.unsplash.com/photo-1602673021157-aabaa6e7b2f2?w=800&q=80', color: '#1A2E3A' },
  { id: '8', title: 'Mescidin İçi', category: 'Camiler', url: 'https://images.unsplash.com/photo-1566395299558-0ff5dfa15eb0?w=800&q=80', color: '#2A1A3A' },
  { id: '9', title: 'Zikir Tesbihi', category: 'İbadet', url: 'https://images.unsplash.com/photo-1562564055-71e051d33c19?w=800&q=80', color: '#1A3A2A' },
  { id: '10', title: 'Arap Kaligrafi', category: 'Sanat', url: 'https://images.unsplash.com/photo-1532635241-17e820acc59f?w=800&q=80', color: '#3A1A1A' },
];

const CATEGORIES = ['Tümü', 'Kutsal Mekanlar', 'Camiler', 'Sanat', 'Kutsal Kitap', 'Doğa', 'İbadet'];

function WallpaperItem({ item }: { item: Wallpaper }) {
  const handleShare = async () => {
    try {
      await Share.share({
        message: `${item.title} - İslami Duvar Kağıdı 🌙\n\nIslamimate uygulamasından\n${item.url}`,
      });
    } catch {}
  };

  const handleDownload = () => {
    Alert.alert('Kaydedildi', `"${item.title}" fotoğrafı paylaşılmak için hazır.`, [
      { text: 'Paylaş', onPress: handleShare },
      { text: 'Tamam', style: 'cancel' },
    ]);
  };

  return (
    <TouchableOpacity style={styles.wallpaperItem} onPress={handleDownload} activeOpacity={0.85}>
      <Image source={{ uri: item.url }} style={styles.wallpaperImage} contentFit="cover" />
      <View style={styles.wallpaperOverlay}>
        <Text style={styles.wallpaperCategory}>{item.category}</Text>
        <Text style={styles.wallpaperTitle}>{item.title}</Text>
        <View style={styles.wallpaperActions}>
          <TouchableOpacity style={styles.wallpaperBtn} onPress={handleShare}>
            <Ionicons name="share-outline" size={16} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.wallpaperBtn} onPress={handleDownload}>
            <Ionicons name="download-outline" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function WallpapersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState('Tümü');

  const filtered = selectedCategory === 'Tümü'
    ? WALLPAPERS
    : WALLPAPERS.filter((w) => w.category === selectedCategory);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: C.background }]}>
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.card }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Duvar Kağıtları</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Category Filter */}
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={(c) => c}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.categoryChip,
              { backgroundColor: C.card, borderColor: C.border },
              selectedCategory === item && { backgroundColor: C.primary, borderColor: C.primary },
            ]}
            onPress={() => setSelectedCategory(item)}
          >
            <Text style={[
              styles.categoryLabel,
              { color: C.textLight },
              selectedCategory === item && styles.categoryLabelActive,
            ]}>
              {item}
            </Text>
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={filtered}
        keyExtractor={(w) => w.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <WallpaperItem item={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  categoryScroll: { paddingHorizontal: 20, paddingVertical: 10, gap: 8 },
  categoryChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  categoryLabel: { fontSize: 13, fontWeight: '500' },
  categoryLabelActive: { color: '#fff', fontWeight: '700' },
  grid: { padding: 16, paddingTop: 4 },
  row: { gap: 12, marginBottom: 12 },
  wallpaperItem: { width: ITEM_WIDTH, height: ITEM_WIDTH * 1.4, borderRadius: 18, overflow: 'hidden', ...Shadow.md },
  wallpaperImage: { width: '100%', height: '100%' },
  wallpaperOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  wallpaperCategory: { fontSize: 9, color: 'rgba(255,255,255,0.8)', fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  wallpaperTitle: { fontSize: 13, color: '#fff', fontWeight: '700', marginVertical: 3 },
  wallpaperActions: { flexDirection: 'row', gap: 6 },
  wallpaperBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
});
