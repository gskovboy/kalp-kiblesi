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
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();

  const today = new Date();
  const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const dateStr = `${dayNames[today.getDay()]}, ${today.getDate()} ${monthNames[today.getMonth()]} ${today.getFullYear()}`;

  const menuGroups = [
    {
      title: 'Özellikler',
      items: [
        {
          id: 'haci',
          icon: 'sparkles-outline' as keyof typeof Ionicons.glyphMap,
          label: 'Hacı AI',
          subtitle: 'İslami yapay zeka asistanı',
          route: '/haci-ai',
          iconBg: C.goldBg,
          iconColor: C.gold,
          badge: 'YENİ',
        },
        {
          id: 'premium',
          icon: 'star-outline' as keyof typeof Ionicons.glyphMap,
          label: "Premium'a Geç",
          subtitle: 'Özel temalar, sınırsız AI',
          route: '/premium',
          iconBg: C.gold + '20',
          iconColor: C.gold,
          badge: 'PRO',
        },
        {
          id: 'wallpapers',
          icon: 'image-outline' as keyof typeof Ionicons.glyphMap,
          label: 'Duvar Kağıtları',
          subtitle: 'İslami wallpaperlar ve temalar',
          route: '/wallpapers',
          iconBg: '#F0EBFB',
          iconColor: '#6B48C8',
        },
        {
          id: 'imsakiye',
          icon: 'calendar-outline' as keyof typeof Ionicons.glyphMap,
          label: 'İmsakiye',
          subtitle: 'Namaz vakitleri',
          route: '/tools/imsakiye',
          iconBg: '#FEF0E6',
          iconColor: '#E07B39',
        },
      ],
    },
    {
      title: 'Takip',
      items: [
        {
          id: 'kaza',
          icon: 'checkmark-done-outline' as keyof typeof Ionicons.glyphMap,
          label: 'Kaza Takibi',
          subtitle: 'Kaza namazı kaydı',
          route: '/tools/kaza-tracker',
          iconBg: '#EEF3FB',
          iconColor: '#3A7BD5',
        },
        {
          id: 'zikir',
          icon: 'radio-button-on' as keyof typeof Ionicons.glyphMap,
          label: 'Zikirmatik',
          subtitle: 'Tesbih sayacı',
          route: '/tools/zikirmatik',
          iconBg: C.green50,
          iconColor: C.primary,
        },
      ],
    },
    {
      title: 'Uygulama',
      items: [
        {
          id: 'settings',
          icon: 'settings-outline' as keyof typeof Ionicons.glyphMap,
          label: 'Ayarlar',
          subtitle: 'Bildirimler, konum, tema',
          route: '/settings',
          iconBg: C.background,
          iconColor: C.textLight,
        },
      ],
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: C.background, paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={[styles.avatar, { backgroundColor: C.primary }]}>
              <Text style={styles.avatarEmoji}>🌙</Text>
            </View>
          </View>
          <Text style={[styles.welcomeText, { color: C.text }]}>Hoş Geldiniz</Text>
          <Text style={[styles.dateText, { color: C.textMuted }]}>{dateStr}</Text>
        </View>

        {/* Premium Banner */}
        <TouchableOpacity
          style={[styles.premiumBanner, { backgroundColor: C.goldBg, borderColor: C.gold }]}
          onPress={() => router.push('/premium')}
          activeOpacity={0.85}
        >
          <Text style={styles.premiumStarEmoji}>✨</Text>
          <View style={styles.premiumBannerText}>
            <Text style={[styles.premiumBannerTitle, { color: C.goldDark }]}>Premium&apos;a Geç</Text>
            <Text style={[styles.premiumBannerSub, { color: C.textMuted }]}>Özel temalar, sınırsız Hacı AI ve daha fazlası</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.gold} />
        </TouchableOpacity>

        {/* Stats Row */}
        <View style={[styles.statsRow, { marginHorizontal: 20 }]}>
          <TouchableOpacity style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border }]} onPress={() => router.push('/tools/kaza-tracker')}>
            <Ionicons name="checkmark-circle" size={24} color={C.primary} />
            <Text style={[styles.statLabel, { color: C.textLight }]}>Kaza Takibi</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border }]} onPress={() => router.push('/tools/zikirmatik')}>
            <Ionicons name="radio-button-on" size={24} color={C.gold} />
            <Text style={[styles.statLabel, { color: C.textLight }]}>Zikirmatik</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border }]} onPress={() => router.push('/tools/imsakiye')}>
            <Ionicons name="time" size={24} color="#3A7BD5" />
            <Text style={[styles.statLabel, { color: C.textLight }]}>Vakitler</Text>
          </TouchableOpacity>
        </View>

        {/* Menu Groups */}
        {menuGroups.map((group) => (
          <View key={group.title} style={styles.menuGroup}>
            <Text style={[styles.menuGroupTitle, { color: C.textMuted }]}>{group.title}</Text>
            <View style={[styles.menuCard, { backgroundColor: C.card, borderColor: C.border }]}>
              {group.items.map((item, idx) => (
                <View key={item.id}>
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => router.push(item.route as never)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.menuIcon, { backgroundColor: item.iconBg }]}>
                      <Ionicons name={item.icon} size={20} color={item.iconColor} />
                    </View>
                    <View style={styles.menuText}>
                      <Text style={[styles.menuLabel, { color: C.text }]}>{item.label}</Text>
                      {item.subtitle && <Text style={[styles.menuSubtitle, { color: C.textMuted }]}>{item.subtitle}</Text>}
                    </View>
                    {item.badge && (
                      <View style={[styles.badge, { backgroundColor: item.id === 'premium' ? C.gold : C.primary }]}>
                        <Text style={styles.badgeText}>{item.badge}</Text>
                      </View>
                    )}
                    <Ionicons name="chevron-forward" size={16} color={C.border} />
                  </TouchableOpacity>
                  {idx < group.items.length - 1 && <View style={[styles.divider, { backgroundColor: C.divider }]} />}
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={[styles.appInfoText, { color: C.textMuted }]}>Islamimate v1.0</Text>
          <Text style={[styles.appInfoSub, { color: C.textMuted }]}>Her hakkı saklıdır • بِسْمِ اللَّهِ</Text>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  avatarContainer: { marginBottom: 12 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  avatarEmoji: { fontSize: 36 },
  welcomeText: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  dateText: { fontSize: 14 },
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 14,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    ...Shadow.sm,
  },
  premiumStarEmoji: { fontSize: 24 },
  premiumBannerText: { flex: 1 },
  premiumBannerTitle: { fontSize: 15, fontWeight: '700' },
  premiumBannerSub: { fontSize: 12, marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    ...Shadow.sm,
    borderWidth: 1,
  },
  statLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  menuGroup: { marginTop: 20, paddingHorizontal: 20 },
  menuGroupTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  menuCard: {
    borderRadius: 16,
    ...Shadow.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: '600' },
  menuSubtitle: { fontSize: 12, marginTop: 1 },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  divider: { height: 1, marginHorizontal: 14 },
  appInfo: {
    alignItems: 'center',
    padding: 24,
    marginTop: 16,
  },
  appInfoText: { fontSize: 13, fontWeight: '600' },
  appInfoSub: { fontSize: 12, marginTop: 4 },
});
