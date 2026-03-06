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

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

interface MenuItem {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  route?: string;
  iconBg: string;
  iconColor: string;
  badge?: string;
}

const MENU_GROUPS: MenuGroup[] = [
  {
    title: 'Özellikler',
    items: [
      {
        id: 'haci',
        icon: 'sparkles-outline',
        label: 'Hacı AI',
        subtitle: 'İslami yapay zeka asistanı',
        route: '/haci-ai',
        iconBg: Colors.amber50,
        iconColor: Colors.gold,
        badge: 'YENİ',
      },
      {
        id: 'wallpapers',
        icon: 'image-outline',
        label: 'Duvar Kağıtları',
        subtitle: 'İslami wallpaperlar ve temalar',
        route: '/wallpapers',
        iconBg: '#F0EBFB',
        iconColor: '#6B48C8',
      },
      {
        id: 'imsakiye',
        icon: 'calendar-outline',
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
        icon: 'checkmark-done-outline',
        label: 'Kaza Takibi',
        subtitle: 'Kaza namazı kaydı',
        route: '/tools/kaza-tracker',
        iconBg: '#EEF3FB',
        iconColor: '#3A7BD5',
      },
      {
        id: 'zikir',
        icon: 'radio-button-on',
        label: 'Zikirmatik',
        subtitle: 'Tesbih sayacı',
        route: '/tools/zikirmatik',
        iconBg: Colors.green50,
        iconColor: Colors.primary,
      },
    ],
  },
  {
    title: 'Uygulama',
    items: [
      {
        id: 'settings',
        icon: 'settings-outline',
        label: 'Ayarlar',
        subtitle: 'Bildirimler, konum, tercihler',
        route: '/settings',
        iconBg: Colors.background,
        iconColor: Colors.textLight,
      },
    ],
  },
];

function MenuItemRow({ item }: { item: MenuItem }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={() => item.route && router.push(item.route as never)}
      activeOpacity={0.7}
    >
      <View style={[styles.menuIcon, { backgroundColor: item.iconBg }]}>
        <Ionicons name={item.icon} size={20} color={item.iconColor} />
      </View>
      <View style={styles.menuText}>
        <Text style={styles.menuLabel}>{item.label}</Text>
        {item.subtitle && <Text style={styles.menuSubtitle}>{item.subtitle}</Text>}
      </View>
      {item.badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={16} color={Colors.border} />
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const today = new Date();
  const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const dateStr = `${dayNames[today.getDay()]}, ${today.getDate()} ${monthNames[today.getMonth()]} ${today.getFullYear()}`;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarEmoji}>🌙</Text>
            </View>
          </View>
          <Text style={styles.welcomeText}>Hoş Geldiniz</Text>
          <Text style={styles.dateText}>{dateStr}</Text>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/tools/kaza-tracker')}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
            <Text style={styles.statLabel}>Kaza Takibi</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/tools/zikirmatik')}>
            <Ionicons name="radio-button-on" size={24} color={Colors.gold} />
            <Text style={styles.statLabel}>Zikirmatik</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => router.push('/tools/imsakiye')}>
            <Ionicons name="time" size={24} color="#3A7BD5" />
            <Text style={styles.statLabel}>Vakitler</Text>
          </TouchableOpacity>
        </View>

        {/* Menu Groups */}
        {MENU_GROUPS.map((group) => (
          <View key={group.title} style={styles.menuGroup}>
            <Text style={styles.menuGroupTitle}>{group.title}</Text>
            <View style={styles.menuCard}>
              {group.items.map((item, idx) => (
                <View key={item.id}>
                  <MenuItemRow item={item} />
                  {idx < group.items.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={styles.appInfoText}>Islamimate v1.0</Text>
          <Text style={styles.appInfoSub}>Her hakkı saklıdır • بِسْمِ اللَّهِ</Text>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  avatarEmoji: {
    fontSize: 36,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    gap: 10,
    marginBottom: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textLight,
    textAlign: 'center',
  },
  menuGroup: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  menuGroupTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  menuCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.border,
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
  menuLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  menuSubtitle: { fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  badge: {
    backgroundColor: Colors.primary,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  divider: { height: 1, backgroundColor: Colors.divider, marginHorizontal: 14 },
  appInfo: {
    alignItems: 'center',
    padding: 24,
    marginTop: 16,
  },
  appInfoText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  appInfoSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
});
