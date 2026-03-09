import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useSupporter } from '@/contexts/SupporterContext';
import BannerAd from '@/components/ads/BannerAd';
import {
  InterstitialAdOverlay,
  useInterstitialAd,
  triggerInterstitialCheck,
} from '@/components/ads/InterstitialAdOverlay';

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const { isSupporter } = useSupporter();
  const { showAd, closeAd } = useInterstitialAd();

  useFocusEffect(
    useCallback(() => {
      triggerInterstitialCheck();
    }, [])
  );

  const TOOLS = [
    {
      id: 'zikirmatik',
      title: 'Zikirmatik',
      subtitle: 'Dijital tesbih sayacı',
      icon: 'radio-button-on' as keyof typeof Ionicons.glyphMap,
      color: C.primary,
      bg: C.green50,
      route: '/tools/zikirmatik',
    },
    {
      id: 'kaza',
      title: 'Kaza Takibi',
      subtitle: 'Kaza namazı kaydı',
      icon: 'checkmark-circle-outline' as keyof typeof Ionicons.glyphMap,
      color: '#3A7BD5',
      bg: '#EEF3FB',
      route: '/tools/kaza-tracker',
    },
    {
      id: 'kible',
      title: 'Kıble Bulucu',
      subtitle: 'Pusula ile kıble yönü',
      icon: 'compass-outline' as keyof typeof Ionicons.glyphMap,
      color: C.gold,
      bg: C.amber50,
      route: '/tools/qibla',
    },
    {
      id: 'imsakiye',
      title: 'İmsakiye',
      subtitle: 'Namaz vakitleri tablosu',
      icon: 'calendar-outline' as keyof typeof Ionicons.glyphMap,
      color: '#E07B39',
      bg: '#FEF0E6',
      route: '/tools/imsakiye',
    },
    {
      id: 'ayet',
      title: 'Ayet Keşfi',
      subtitle: 'Paylaşılabilir ayet kartları',
      icon: 'book-outline' as keyof typeof Ionicons.glyphMap,
      color: '#5C4033',
      bg: '#F5EFE8',
      route: '/tools/ayet-discovery',
    },
    {
      id: 'cuma',
      title: 'Cuma Mesajları',
      subtitle: 'Paylaşılabilir cuma kartları',
      icon: 'chatbox-ellipses-outline' as keyof typeof Ionicons.glyphMap,
      color: '#6B48C8',
      bg: '#F0EBFB',
      route: '/tools/cuma-mesajlari',
    },
    {
      id: 'cami',
      title: 'En Yakın Cami',
      subtitle: 'Yakınımdaki camiler',
      icon: 'location-outline' as keyof typeof Ionicons.glyphMap,
      color: '#D94F4F',
      bg: '#FDEEEE',
      route: '/tools/en-yakin-cami',
    },
    {
      id: 'haci',
      title: 'Hacı AI',
      subtitle: 'İslami soru & cevap',
      icon: 'sparkles-outline' as keyof typeof Ionicons.glyphMap,
      color: C.gold,
      bg: C.amber50,
      route: '/haci-ai',
    },
  ];

  const PREMIUM_TOOLS = [
    {
      id: 'wallpapers',
      title: 'Duvar Kağıtları',
      subtitle: 'İslami wallpapers & temalar',
      icon: 'image-outline' as keyof typeof Ionicons.glyphMap,
      color: '#6B48C8',
      bg: '#F0EBFB',
      route: '/wallpapers',
    },
    ...(isSupporter
      ? []
      : [
          {
            id: 'supporter',
            title: 'Reklamları Kaldır',
            subtitle: 'Destekçi olun · Tek ödeme',
            icon: 'heart-outline' as keyof typeof Ionicons.glyphMap,
            color: '#C9A84C',
            bg: '#FBF4E3',
            route: '/premium',
          },
        ]),
  ];

  return (
    <View style={[styles.container, { backgroundColor: C.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: C.text }]}>Araçlar</Text>
        <Text style={[styles.subtitle, { color: C.textMuted }]}>İslami araçlar ve özellikler</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.sectionLabel, { color: C.textMuted }]}>İslami Araçlar</Text>
        <View style={styles.grid}>
          {TOOLS.map((tool) => (
            <TouchableOpacity
              key={tool.id}
              style={[styles.toolCard, { backgroundColor: C.card, borderColor: C.border }]}
              onPress={() => router.push(tool.route as never)}
              activeOpacity={0.7}
            >
              <View style={[styles.toolIcon, { backgroundColor: tool.bg }]}>
                <Ionicons name={tool.icon} size={26} color={tool.color} />
              </View>
              <Text style={[styles.toolTitle, { color: C.text }]}>{tool.title}</Text>
              <Text style={[styles.toolSubtitle, { color: C.textMuted }]}>{tool.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: C.textMuted, marginTop: 24 }]}>Premium</Text>
        {PREMIUM_TOOLS.map((tool) => (
          <TouchableOpacity
            key={tool.id}
            style={[styles.premiumCard, { backgroundColor: C.card, borderColor: tool.id === 'premium' ? C.gold : C.border }]}
            onPress={() => router.push(tool.route as never)}
            activeOpacity={0.7}
          >
            <View style={[styles.premiumIcon, { backgroundColor: tool.bg }]}>
              <Ionicons name={tool.icon} size={24} color={tool.color} />
            </View>
            <View style={styles.premiumText}>
              <Text style={[styles.premiumTitle, { color: C.text }]}>{tool.title}</Text>
              <Text style={[styles.premiumSubtitle, { color: C.textMuted }]}>{tool.subtitle}</Text>
            </View>
            <View style={[styles.premiumBadge, { backgroundColor: tool.id === 'supporter' ? C.gold : '#6B48C8' }]}>
              <Text style={styles.premiumBadgeText}>{tool.id === 'supporter' ? '❤' : 'PRO'}</Text>
            </View>
          </TouchableOpacity>
        ))}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Banner Ad at Bottom */}
      <BannerAd />

      {/* Interstitial Ad Overlay */}
      <InterstitialAdOverlay visible={showAd} onClose={closeAd} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: 2 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16 },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 14,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  toolCard: {
    width: '47%',
    borderRadius: 20,
    padding: 16,
    ...Shadow.sm,
    borderWidth: 1,
  },
  toolIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  toolTitle: { fontSize: 15, fontWeight: '700', marginBottom: 3 },
  toolSubtitle: { fontSize: 11, lineHeight: 16 },
  premiumCard: {
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    ...Shadow.sm,
    borderWidth: 1,
  },
  premiumIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  premiumText: { flex: 1 },
  premiumTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  premiumSubtitle: { fontSize: 12 },
  premiumBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  premiumBadgeText: { fontSize: 10, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
});
