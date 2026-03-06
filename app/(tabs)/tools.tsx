import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadow } from '@/constants/theme';

interface ToolItem {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
  route: string;
}

const TOOLS: ToolItem[] = [
  {
    id: 'zikirmatik',
    title: 'Zikirmatik',
    subtitle: 'Dijital tesbih sayacı',
    icon: 'radio-button-on',
    color: Colors.primary,
    bg: Colors.green50,
    route: '/tools/zikirmatik',
  },
  {
    id: 'kaza',
    title: 'Kaza Takibi',
    subtitle: 'Kaza namazı kaydı',
    icon: 'checkmark-circle-outline',
    color: '#3A7BD5',
    bg: '#EEF3FB',
    route: '/tools/kaza-tracker',
  },
  {
    id: 'kible',
    title: 'Kıble Bulucu',
    subtitle: 'Pusula ile kıble yönü',
    icon: 'compass-outline',
    color: Colors.gold,
    bg: Colors.amber50,
    route: '/tools/qibla',
  },
  {
    id: 'imsakiye',
    title: 'İmsakiye',
    subtitle: 'Namaz vakitleri tablosu',
    icon: 'calendar-outline',
    color: '#E07B39',
    bg: '#FEF0E6',
    route: '/tools/imsakiye',
  },
  {
    id: 'ayet',
    title: 'Ayet Keşfi',
    subtitle: 'Paylaşılabilir ayet kartları',
    icon: 'book-outline',
    color: '#5C4033',
    bg: '#F5EFE8',
    route: '/tools/ayet-discovery',
  },
  {
    id: 'cuma',
    title: 'Cuma Mesajları',
    subtitle: 'Paylaşılabilir cuma kartları',
    icon: 'chatbox-ellipses-outline',
    color: '#6B48C8',
    bg: '#F0EBFB',
    route: '/tools/cuma-mesajlari',
  },
  {
    id: 'cami',
    title: 'En Yakın Cami',
    subtitle: 'Yakınımdaki camiler',
    icon: 'location-outline',
    color: '#D94F4F',
    bg: '#FDEEEE',
    route: '/tools/en-yakin-cami',
  },
  {
    id: 'haci',
    title: 'Hacı AI',
    subtitle: 'İslami soru & cevap',
    icon: 'sparkles-outline',
    color: Colors.gold,
    bg: Colors.amber50,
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
];

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Araçlar</Text>
        <Text style={styles.subtitle}>İslami araçlar ve özellikler</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Main Tools Grid */}
        <Text style={styles.sectionLabel}>İslami Araçlar</Text>
        <View style={styles.grid}>
          {TOOLS.map((tool) => (
            <TouchableOpacity
              key={tool.id}
              style={styles.toolCard}
              onPress={() => router.push(tool.route as never)}
              activeOpacity={0.7}
            >
              <View style={[styles.toolIcon, { backgroundColor: tool.bg }]}>
                <Ionicons name={tool.icon} size={26} color={tool.color} />
              </View>
              <Text style={styles.toolTitle}>{tool.title}</Text>
              <Text style={styles.toolSubtitle}>{tool.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Premium Section */}
        <Text style={[styles.sectionLabel, { marginTop: 24 }]}>Premium</Text>
        {PREMIUM_TOOLS.map((tool) => (
          <TouchableOpacity
            key={tool.id}
            style={styles.premiumCard}
            onPress={() => router.push(tool.route as never)}
            activeOpacity={0.7}
          >
            <View style={[styles.premiumIcon, { backgroundColor: tool.bg }]}>
              <Ionicons name={tool.icon} size={24} color={tool.color} />
            </View>
            <View style={styles.premiumText}>
              <Text style={styles.premiumTitle}>{tool.title}</Text>
              <Text style={styles.premiumSubtitle}>{tool.subtitle}</Text>
            </View>
            <View style={styles.premiumBadge}>
              <Text style={styles.premiumBadgeText}>PRO</Text>
            </View>
          </TouchableOpacity>
        ))}

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  toolCard: {
    width: '47%',
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 16,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toolIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  toolTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 3,
  },
  toolSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  premiumCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  premiumIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumText: {
    flex: 1,
  },
  premiumTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  premiumSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  premiumBadge: {
    backgroundColor: Colors.gold,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  premiumBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
});
