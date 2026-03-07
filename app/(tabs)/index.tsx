import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadow } from '@/constants/theme';
import { ESMAUL_HUSNA, DAILY_DUAS, ISLAMIC_FACTS } from '@/constants/islamicData';
import { fetchPrayerTimes, getNextPrayer, getPrayerList, DailyPrayerTimes } from '@/lib/prayerTimes';
import Svg, { Circle, G, Polygon, Path } from 'react-native-svg';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.72;

function GeometricPattern() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 200 200" style={StyleSheet.absoluteFillObject} opacity={0.08}>
      <G stroke="#FFFFFF" strokeWidth="0.8" fill="none">
        <Polygon points="100,20 180,70 180,130 100,180 20,130 20,70" />
        <Polygon points="100,40 160,75 160,125 100,160 40,125 40,75" />
        <Polygon points="100,60 140,80 140,120 100,140 60,120 60,80" />
        <Circle cx="100" cy="100" r="50" />
        <Circle cx="100" cy="100" r="30" />
        <Path d="M100,50 L100,150 M50,100 L150,100 M65,65 L135,135 M135,65 L65,135" />
      </G>
    </Svg>
  );
}

function getGreeting(): { title: string; sub: string; icon: string } {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return { title: 'Hayırlı Sabahlar', sub: 'Bugün de Allah\'ın rahmetiyle başlayın', icon: '🌅' };
  } else if (hour >= 12 && hour < 17) {
    return { title: 'Hayırlı Öğleler', sub: 'Allah sizi her an koruyup kollusun', icon: '☀️' };
  } else if (hour >= 17 && hour < 21) {
    return { title: 'Hayırlı Akşamlar', sub: 'Güzel bir günü dua ile bitirin', icon: '🌇' };
  } else {
    return { title: 'Hayırlı Geceler', sub: 'Geceniz huzur ve rahmet dolu olsun', icon: '🌙' };
  }
}

function getDailyIndex(): number {
  const now = new Date();
  return now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [prayerTimes, setPrayerTimes] = useState<DailyPrayerTimes | null>(null);
  const [nextPrayer, setNextPrayer] = useState<{ name: string; time: string; countdown: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const greeting = getGreeting();
  const dayIndex = getDailyIndex();
  const todayName = ESMAUL_HUSNA[dayIndex % ESMAUL_HUSNA.length];
  const todayDua = DAILY_DUAS[dayIndex % DAILY_DUAS.length];
  const todayFact = ISLAMIC_FACTS[dayIndex % ISLAMIC_FACTS.length];

  const loadPrayerTimes = useCallback(async () => {
    try {
      const times = await fetchPrayerTimes();
      setPrayerTimes(times);
      setNextPrayer(getNextPrayer(times));
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    loadPrayerTimes();
    const interval = setInterval(() => {
      if (prayerTimes) setNextPrayer(getNextPrayer(prayerTimes));
    }, 60000);
    return () => clearInterval(interval);
  }, [loadPrayerTimes, prayerTimes]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPrayerTimes();
    setRefreshing(false);
  };

  const prayerList = prayerTimes ? getPrayerList(prayerTimes) : [];
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.appName}>Islamimate</Text>
          <Text style={styles.greeting}>{greeting.icon} {greeting.title}</Text>
          <Text style={styles.greetingSub}>{greeting.sub}</Text>
        </View>
        <TouchableOpacity style={styles.settingsBtn} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Prayer Countdown Card */}
      <View style={styles.prayerCard}>
        <GeometricPattern />
        <View style={styles.prayerCardContent}>
          <View style={styles.prayerLeft}>
            <Text style={styles.prayerLabel}>Sonraki Namaz</Text>
            <Text style={styles.prayerName}>{nextPrayer?.name ?? '...'}</Text>
            <Text style={styles.prayerTime}>{nextPrayer?.time ?? '--:--'}</Text>
          </View>
          <View style={styles.prayerRight}>
            <Ionicons name="time-outline" size={20} color="rgba(255,255,255,0.8)" />
            <Text style={styles.countdownLabel}>Kalan Süre</Text>
            <Text style={styles.countdown}>{nextPrayer?.countdown ?? '...'}</Text>
          </View>
        </View>
        {/* Prayer Times Row */}
        <View style={styles.prayerRow}>
          {prayerList.map((p) => {
            const isActive = p.minutes <= currentMins &&
              (prayerList.findIndex(pp => pp.minutes > currentMins) === -1 ||
               prayerList.findIndex(pp => pp.minutes > currentMins) > prayerList.indexOf(p));
            return (
              <View key={p.name} style={[styles.prayerTimeItem, isActive && styles.prayerTimeItemActive]}>
                <Text style={[styles.prayerTimeName, isActive && styles.prayerTimeNameActive]}>{p.displayName}</Text>
                <Text style={[styles.prayerTimeValue, isActive && styles.prayerTimeValueActive]}>{p.time}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Daily Cards */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Günün Rehberi</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
          {/* Günün İsmi */}
          <TouchableOpacity style={[styles.dailyCard, styles.nameCard]}>
            <View style={styles.dailyCardBadge}>
              <Text style={styles.dailyCardBadgeText}>Günün İsmi</Text>
            </View>
            <Text style={styles.nameArabic}>{todayName.arabic}</Text>
            <Text style={styles.nameTurkish}>{todayName.turkish}</Text>
            <Text style={styles.nameMeaning}>{todayName.meaning}</Text>
            <Text style={styles.nameDesc} numberOfLines={3}>{todayName.description}</Text>
          </TouchableOpacity>

          {/* Günün Duası */}
          <TouchableOpacity style={[styles.dailyCard, styles.duaCard]}>
            <View style={[styles.dailyCardBadge, styles.duaBadge]}>
              <Text style={styles.dailyCardBadgeText}>Günün Duası</Text>
            </View>
            <Text style={styles.duaArabic}>{todayDua.arabic}</Text>
            <Text style={styles.duaTurkish}>{todayDua.turkish}</Text>
            <View style={styles.duaWhenBadge}>
              <Ionicons name="time-outline" size={12} color={Colors.gold} />
              <Text style={styles.duaWhen}>{todayDua.when}</Text>
            </View>
          </TouchableOpacity>

          {/* Günlük Bilgi */}
          <TouchableOpacity style={[styles.dailyCard, styles.factCard]}>
            <View style={[styles.dailyCardBadge, styles.factBadge]}>
              <Text style={styles.dailyCardBadgeText}>Günlük Bilgi</Text>
            </View>
            <Text style={styles.factCategory}>{todayFact.category}</Text>
            <Text style={styles.factTitle}>{todayFact.title}</Text>
            <Text style={styles.factContent}>{todayFact.content}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Quick Tools */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Hızlı Erişim</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/tools')}>
            <Text style={styles.seeAll}>Tümü →</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.quickTools}>
          {QUICK_TOOLS.map((tool) => (
            <TouchableOpacity
              key={tool.id}
              style={styles.quickTool}
              onPress={() => router.push(tool.route as never)}
            >
              <View style={[styles.quickToolIcon, { backgroundColor: tool.color }]}>
                <Ionicons name={tool.icon as keyof typeof Ionicons.glyphMap} size={24} color="#fff" />
              </View>
              <Text style={styles.quickToolLabel}>{tool.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Hacı AI Banner */}
      <TouchableOpacity style={styles.aiBanner} onPress={() => router.push('/haci-ai')}>
        <View style={styles.aiBannerContent}>
          <View style={styles.aiIconWrapper}>
            <Ionicons name="sparkles" size={28} color={Colors.gold} />
          </View>
          <View style={styles.aiBannerText}>
            <Text style={styles.aiBannerTitle}>Hacı AI</Text>
            <Text style={styles.aiBannerSub}>İslami sorularınız için yapay zeka asistanı</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.primary} />
        </View>
      </TouchableOpacity>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

const QUICK_TOOLS = [
  { id: 1, label: 'Zikirmatik', icon: 'radio-button-on', color: Colors.primary, route: '/tools/zikirmatik' },
  { id: 2, label: 'Kıble', icon: 'compass', color: Colors.gold, route: '/tools/qibla' },
  { id: 3, label: 'Kaza', icon: 'checkmark-circle', color: '#3A7BD5', route: '/tools/kaza-tracker' },
  { id: 4, label: 'Ayetler', icon: 'book', color: '#5C4033', route: '/tools/ayet-discovery' },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerLeft: {
    flex: 1,
  },
  appName: {
    fontSize: 13,
    color: Colors.gold,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  greetingSub: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  prayerCard: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: Colors.primary,
    borderRadius: 20,
    overflow: 'hidden',
    ...Shadow.lg,
  },
  prayerCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
  },
  prayerLeft: {},
  prayerLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  prayerName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 2,
  },
  prayerTime: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  prayerRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  countdownLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    marginBottom: 2,
  },
  countdown: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.goldLight,
  },
  prayerRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.15)',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  prayerTimeItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: 8,
  },
  prayerTimeItemActive: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  prayerTimeName: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
    marginBottom: 2,
  },
  prayerTimeNameActive: {
    color: Colors.goldLight,
    fontWeight: '700',
  },
  prayerTimeValue: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  prayerTimeValueActive: {
    color: '#fff',
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 14,
  },
  seeAll: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 14,
  },
  horizontalScroll: {
    gap: 14,
    paddingRight: 20,
  },
  dailyCard: {
    width: CARD_WIDTH,
    borderRadius: 20,
    padding: 20,
    ...Shadow.md,
  },
  nameCard: {
    backgroundColor: Colors.primary,
  },
  duaCard: {
    backgroundColor: Colors.primaryDark,
  },
  factCard: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dailyCardBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 12,
  },
  duaBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  factBadge: {
    backgroundColor: Colors.green50,
  },
  dailyCardBadgeText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  nameArabic: {
    fontSize: 28,
    color: Colors.goldLight,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 6,
  },
  nameTurkish: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '700',
    marginBottom: 2,
  },
  nameMeaning: {
    fontSize: 14,
    color: Colors.goldLight,
    fontWeight: '600',
    marginBottom: 8,
  },
  nameDesc: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 18,
  },
  duaArabic: {
    fontSize: 18,
    color: Colors.goldLight,
    fontWeight: '500',
    textAlign: 'right',
    marginBottom: 10,
    lineHeight: 28,
  },
  duaTurkish: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 20,
    marginBottom: 12,
  },
  duaWhenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  duaWhen: {
    fontSize: 11,
    color: Colors.goldLight,
    fontWeight: '500',
  },
  factCategory: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  factTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 8,
  },
  factContent: {
    fontSize: 13,
    color: Colors.textLight,
    lineHeight: 20,
  },
  quickTools: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickTool: {
    alignItems: 'center',
    gap: 6,
  },
  quickToolIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  quickToolLabel: {
    fontSize: 11,
    color: Colors.textLight,
    fontWeight: '600',
  },
  aiBanner: {
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.gold,
    ...Shadow.sm,
  },
  aiBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  aiIconWrapper: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: Colors.goldBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBannerText: {
    flex: 1,
  },
  aiBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  aiBannerSub: {
    fontSize: 12,
    color: Colors.textMuted,
  },
});
