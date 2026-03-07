import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Share,
  Modal,
  ActivityIndicator,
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
  thumb: string;
  color: string;
}

const WALLPAPERS: Wallpaper[] = [
  // Kutsal Mekanlar
  {
    id: '1',
    title: 'Kabe Gece',
    category: 'Kutsal Mekanlar',
    url: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?w=400&q=70',
    color: '#1B2E4A',
  },
  {
    id: '2',
    title: 'Mescid-i Nebevi',
    category: 'Kutsal Mekanlar',
    url: 'https://images.unsplash.com/photo-1519817914152-22d216bb9170?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1519817914152-22d216bb9170?w=400&q=70',
    color: '#2E4A1B',
  },
  // Camiler
  {
    id: '3',
    title: 'Mavi Cami',
    category: 'Camiler',
    url: 'https://images.unsplash.com/photo-1527149066432-71ad33fb78e5?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1527149066432-71ad33fb78e5?w=400&q=70',
    color: '#1B2C4A',
  },
  {
    id: '4',
    title: 'Gün Batımı Cami',
    category: 'Camiler',
    url: 'https://images.unsplash.com/photo-1580418827493-f2b22c0a76cb?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1580418827493-f2b22c0a76cb?w=400&q=70',
    color: '#4A2E1B',
  },
  {
    id: '5',
    title: 'Cami İçi',
    category: 'Camiler',
    url: 'https://images.unsplash.com/photo-1566395299558-0ff5dfa15eb0?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1566395299558-0ff5dfa15eb0?w=400&q=70',
    color: '#2A1A3A',
  },
  {
    id: '6',
    title: 'Cami Minaresi',
    category: 'Camiler',
    url: 'https://images.unsplash.com/photo-1545309463-8e3f4a4d0dd4?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1545309463-8e3f4a4d0dd4?w=400&q=70',
    color: '#1A2E3A',
  },
  // Sanat
  {
    id: '7',
    title: 'İslami Geometri',
    category: 'Sanat',
    url: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=400&q=70',
    color: '#2E1B4A',
  },
  {
    id: '8',
    title: 'Arap Kaligrafi',
    category: 'Sanat',
    url: 'https://images.unsplash.com/photo-1532635241-17e820acc59f?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1532635241-17e820acc59f?w=400&q=70',
    color: '#3A1A1A',
  },
  {
    id: '9',
    title: 'Mozaik Sanatı',
    category: 'Sanat',
    url: 'https://images.unsplash.com/photo-1543001928-b1a4cc5f82cd?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1543001928-b1a4cc5f82cd?w=400&q=70',
    color: '#1A1A3A',
  },
  // Kutsal Kitap
  {
    id: '10',
    title: 'Kuran Sayfası',
    category: 'Kutsal Kitap',
    url: 'https://images.unsplash.com/photo-1585449716926-ef9c9d478f87?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1585449716926-ef9c9d478f87?w=400&q=70',
    color: '#3A2A1A',
  },
  // Doğa
  {
    id: '11',
    title: 'Ramazan Hilali',
    category: 'Doğa',
    url: 'https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?w=400&q=70',
    color: '#1A2E3A',
  },
  {
    id: '12',
    title: 'Çöl Günbatımı',
    category: 'Doğa',
    url: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=400&q=70',
    color: '#3A2A10',
  },
  // İbadet
  {
    id: '13',
    title: 'Zikir Tesbihi',
    category: 'İbadet',
    url: 'https://images.unsplash.com/photo-1562564055-71e051d33c19?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1562564055-71e051d33c19?w=400&q=70',
    color: '#1A3A2A',
  },
  {
    id: '14',
    title: 'Namaz Vakti',
    category: 'İbadet',
    url: 'https://images.unsplash.com/photo-1602673021157-aabaa6e7b2f2?w=1200&q=90',
    thumb: 'https://images.unsplash.com/photo-1602673021157-aabaa6e7b2f2?w=400&q=70',
    color: '#2A1A3A',
  },
];

const CATEGORIES = ['Tümü', 'Kutsal Mekanlar', 'Camiler', 'Sanat', 'Kutsal Kitap', 'Doğa', 'İbadet'];

function WallpaperItem({ item, onPress }: { item: Wallpaper; onPress: (w: Wallpaper) => void }) {
  const [loading, setLoading] = useState(true);

  return (
    <TouchableOpacity style={styles.wallpaperItem} onPress={() => onPress(item)} activeOpacity={0.85}>
      {loading && (
        <View style={[styles.loadingOverlay, { backgroundColor: item.color }]}>
          <ActivityIndicator size="small" color="rgba(255,255,255,0.6)" />
        </View>
      )}
      <Image
        source={{ uri: item.thumb }}
        style={styles.wallpaperImage}
        contentFit="cover"
        onLoadEnd={() => setLoading(false)}
      />
      <View style={styles.wallpaperOverlay}>
        <Text style={styles.wallpaperCategory}>{item.category}</Text>
        <Text style={styles.wallpaperTitle}>{item.title}</Text>
      </View>
    </TouchableOpacity>
  );
}

function PreviewModal({
  item,
  onClose,
}: {
  item: Wallpaper | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);

  const handleShare = async () => {
    if (!item) return;
    try {
      await Share.share({
        message: `${item.title} - İslami Duvar Kağıdı 🌙\n\nIslamimate uygulamasından:\n${item.url}`,
        url: item.url,
        title: item.title,
      });
    } catch {}
  };

  if (!item) return null;

  return (
    <Modal
      visible={!!item}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        {/* Background image */}
        {loading && (
          <View style={[styles.modalLoadingBg, { backgroundColor: item.color }]}>
            <ActivityIndicator size="large" color="rgba(255,255,255,0.7)" />
            <Text style={styles.modalLoadingText}>Yükleniyor...</Text>
          </View>
        )}
        <Image
          source={{ uri: item.url }}
          style={styles.modalImage}
          contentFit="cover"
          onLoadEnd={() => setLoading(false)}
        />

        {/* Top bar */}
        <View style={[styles.modalTopBar, { paddingTop: (insets.top || 44) + 12 }]}>
          <TouchableOpacity style={styles.modalIconBtn} onPress={onClose}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.modalTitleBox}>
            <Text style={styles.modalTitle}>{item.title}</Text>
            <Text style={styles.modalSubtitle}>{item.category}</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>

        {/* Bottom bar */}
        <View style={[styles.modalBottomBar, { paddingBottom: (insets.bottom || 20) + 16 }]}>
          <Text style={styles.modalHint}>
            {'📱 Telefon duvar kağıdı olarak ayarlamak için paylaş → "Fotoğraflara Kaydet"'}
          </Text>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <Ionicons name="share-outline" size={20} color="#fff" />
            <Text style={styles.shareBtnText}>Paylaş / Kaydet</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function WallpapersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [previewItem, setPreviewItem] = useState<Wallpaper | null>(null);

  const filtered =
    selectedCategory === 'Tümü'
      ? WALLPAPERS
      : WALLPAPERS.filter((w) => w.category === selectedCategory);

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: C.background },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: C.card }]}
          onPress={() => router.back()}
        >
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
            <Text
              style={[
                styles.categoryLabel,
                { color: C.textLight },
                selectedCategory === item && styles.categoryLabelActive,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Count info */}
      <View style={styles.countRow}>
        <Text style={[styles.countText, { color: C.textMuted }]}>
          {filtered.length} duvar kağıdı
        </Text>
        <Text style={[styles.tapHint, { color: C.textMuted }]}>
          {'Önizleme için dokun 👆'}
        </Text>
      </View>

      {/* Grid */}
      <FlatList
        data={filtered}
        keyExtractor={(w) => w.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <WallpaperItem item={item} onPress={(w) => setPreviewItem(w)} />
        )}
      />

      {/* Full screen preview */}
      <PreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  categoryScroll: { paddingHorizontal: 20, paddingVertical: 10, gap: 8 },
  categoryChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  categoryLabel: { fontSize: 13, fontWeight: '500' },
  categoryLabelActive: { color: '#fff', fontWeight: '700' },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  countText: { fontSize: 12, fontWeight: '500' },
  tapHint: { fontSize: 11 },
  grid: { padding: 16, paddingTop: 4 },
  row: { gap: 12, marginBottom: 12 },
  wallpaperItem: {
    width: ITEM_WIDTH,
    height: ITEM_WIDTH * 1.5,
    borderRadius: 18,
    overflow: 'hidden',
    ...Shadow.md,
  },
  wallpaperImage: { width: '100%', height: '100%' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  wallpaperOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  wallpaperCategory: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  wallpaperTitle: { fontSize: 13, color: '#fff', fontWeight: '700', marginTop: 2 },

  // Modal
  modalContainer: { flex: 1, backgroundColor: '#000' },
  modalLoadingBg: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    zIndex: 0,
  },
  modalLoadingText: { color: 'rgba(255,255,255,0.6)', fontSize: 14 },
  modalImage: { ...StyleSheet.absoluteFillObject },
  modalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitleBox: { flex: 1, alignItems: 'center' },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  modalSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  modalBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    gap: 14,
  },
  modalHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    lineHeight: 18,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 28,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  shareBtnText: { fontSize: 16, color: '#fff', fontWeight: '700' },
});
