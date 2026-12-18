import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Share,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G, Polygon, Path } from 'react-native-svg';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useSupporter } from '@/contexts/SupporterContext';
import { ESMAUL_HUSNA, DAILY_DUAS, ISLAMIC_FACTS } from '@/constants/islamicData';
import { fetchPrayerTimesForUserSettings, getPrayerList, DailyPrayerTimes } from '@/lib/prayerTimes';
import {
  getTodayPrayers,
  togglePrayer,
  getCompletedCount,
  DAILY_PRAYER_LIST,
  DailyPrayerRecord,
  PrayerKey,
} from '@/lib/dailyPrayers';
import DailyAyahWidget from '@/components/widgets/DailyAyahWidget';
import DhikrQuickWidget from '@/components/widgets/DhikrQuickWidget';
import CelebrationOverlay from '@/components/CelebrationOverlay';
import BannerAd from '@/components/ads/BannerAd';
import {
  InterstitialAdOverlay,
  useInterstitialAd,
  triggerInterstitialCheck,
} from '@/components/ads/InterstitialAdOverlay';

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

function PrayerProgressRing({
  completed,
  total,
  size,
  primaryColor,
  goldColor,
}: {
  completed: number;
  total: number;
  size: number;
  primaryColor: string;
  goldColor: string;
}) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? completed / total : 0;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth={6}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={goldColor}
        strokeWidth={6}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        rotation="-90"
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}

function getGreeting(): { title: string; sub: string; icon: string } {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return { title: 'Hay\u0131rl\u0131 Sabahlar', sub: 'Bug\u00FCn de Allah\'\u0131n rahmetiyle ba\u015Flay\u0131n', icon: '\u{1F305}' };
  } else if (hour >= 12 && hour < 17) {
    return { title: 'Hay\u0131rl\u0131 \u00D6\u011Fleler', sub: 'Allah sizi her an koruyup kollas\u0131n', icon: '\u2600\uFE0F' };
  } else if (hour >= 17 && hour < 21) {
    return { title: 'Hay\u0131rl\u0131 Ak\u015Famlar', sub: 'G\u00FCzel bir g\u00FCn\u00FC dua ile bitirin', icon: '\u{1F307}' };
  } else {
    return { title: 'Hay\u0131rl\u0131 Geceler', sub: 'Geceniz huzur ve rahmet dolu olsun', icon: '\u{1F319}' };
  }
}

function getDailyIndex(): number {
  const now = new Date();
  return now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
}

const QUICK_TOOLS = [
  { id: 1, label: 'Zikirmatik', icon: 'radio-button-on', color: '#1B6B4A', route: '/tools/zikirmatik' },
  { id: 2, label: 'K\u0131ble', icon: 'compass', color: '#C9A84C', route: '/tools/qibla' },
  { id: 3, label: 'Kaza', icon: 'checkmark-circle', color: '#3A7BD5', route: '/tools/kaza-tracker' },
  { id: 4, label: 'Ayetler', icon: 'book', color: '#5C4033', route: '/tools/ayet-discovery' },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C, isDark, toggleTheme } = useTheme();
  const { isSupporter } = useSupporter();
  const { showAd, closeAd } = useInterstitialAd();
  const [prayerTimes, setPrayerTimes] = useState<DailyPrayerTimes | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dailyRecord, setDailyRecord] = useState<DailyPrayerRecord | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [userName, setUserName] = useState<string>('');
  const [widgetSettings, setWidgetSettings] = useState({
    showPrayerWidget: true,
    showNameWidget: true,
    showDuaWidget: true,
  });

  const greeting = getGreeting();
  const dayIndex = getDailyIndex();
  const todayName = ESMAUL_HUSNA[dayIndex % ESMAUL_HUSNA.length];
  const todayDua = DAILY_DUAS[dayIndex % DAILY_DUAS.length];
  const todayFact = ISLAMIC_FACTS[dayIndex % ISLAMIC_FACTS.length];

  const loadPrayerTimes = useCallback(async () => {
    try {
      const times = await fetchPrayerTimesForUserSettings();
      setPrayerTimes(times);
    } catch {
      // silently fail
    }
  }, []);

  const loadDailyPrayers = useCallback(async () => {
    const record = await getTodayPrayers();
    setDailyRecord(record);
  }, []);

  useEffect(() => {
    loadPrayerTimes();
    loadDailyPrayers();
    return () => {};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload user name, widget preferences & prayer times each time home tab is focused
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem('@nuryolu_profile').then(async (val) => {
        if (!val) {
          val = await AsyncStorage.getItem('@islamimate_profile');
        }
        if (val) {
          try {
            const profile = JSON.parse(val);
            setUserName(profile.firstName?.trim() ?? '');
          } catch {
            setUserName('');
          }
        } else {
          setUserName('');
        }
      });

      AsyncStorage.getItem('@nuryolu_settings').then(async (val) => {
        if (!val) {
          val = await AsyncStorage.getItem('@islamimate_settings');
        }
        if (val) {
          try {
            const saved = JSON.parse(val);
            setWidgetSettings({
              showPrayerWidget: typeof saved.showPrayerWidget === 'boolean' ? saved.showPrayerWidget : true,
              showNameWidget: typeof saved.showNameWidget === 'boolean' ? saved.showNameWidget : true,
              showDuaWidget: typeof saved.showDuaWidget === 'boolean' ? saved.showDuaWidget : true,
            });
          } catch {
            setWidgetSettings({ showPrayerWidget: true, showNameWidget: true, showDuaWidget: true });
          }
        } else {
          setWidgetSettings({ showPrayerWidget: true, showNameWidget: true, showDuaWidget: true });
        }
      });

      loadDailyPrayers();
      // Trigger interstitial check on home focus (non-sensitive screen)
      loadPrayerTimes();
      triggerInterstitialCheck();
    }, [loadPrayerTimes, loadDailyPrayers])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadPrayerTimes(), loadDailyPrayers()]);
    setRefreshing(false);
  };

  const handleTogglePrayer = async (key: PrayerKey, current: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updated = await togglePrayer(key, !current);
    setDailyRecord(updated);
    const newCount = getCompletedCount(updated);
    if (newCount === totalPrayers) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowCelebration(true);
    }
  };

  const handleCelebrationFinish = useCallback(() => {
    setShowCelebration(false);
  }, []);

  const prayerList = prayerTimes ? getPrayerList(prayerTimes) : [];
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const completedCount = dailyRecord ? getCompletedCount(dailyRecord) : 0;
  const totalPrayers = DAILY_PRAYER_LIST.length;

  return (
    <View style={{ flex: 1, backgroundColor: C.background, paddingTop: insets.top }}>
      {/* Premium Celebration Overlay (replaces basic Animated.spring) */}
      <CelebrationOverlay
        visible={showCelebration}
        onFinish={handleCelebrationFinish}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.appName, { color: C.gold }]}>KALP KIBLESİ</Text>
            <Text style={[styles.greeting, { color: C.text }]}>
              {greeting.icon}{' '}
              {userName ? `${greeting.title}, ${userName}` : greeting.title}
            </Text>
            <Text style={[styles.greetingSub, { color: C.textMuted }]}>{greeting.sub}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.settingsBtn, { backgroundColor: C.card, ...Shadow.sm }]}
              onPress={toggleTheme}
              accessibilityLabel={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
            >
              <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={20} color={C.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.settingsBtn, { backgroundColor: C.card, ...Shadow.sm }]}
              onPress={() => router.push('/settings')}
              accessibilityLabel="Ayarlar"
            >
              <Ionicons name="settings-outline" size={22} color={C.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Home Screen Widgets Section */}
        <View style={styles.widgetsSection}>
          {/* Daily Ayah Widget */}
          <DailyAyahWidget />

          {/* Quick Dhikr Widget with Notification Actions */}
          <DhikrQuickWidget />
        </View>

        {/* Prayer Times Row Card */}
        {widgetSettings.showPrayerWidget && (
          <View style={[styles.prayerCard, { backgroundColor: C.primary }]}>
            <GeometricPattern />
            <View style={styles.prayerCardContent}>
              <View style={styles.prayerLeft}>
                <Text style={styles.prayerLabel}>Namaz Vakitleri</Text>
                <Text style={styles.prayerName}>{prayerTimes?.city ?? '...'}</Text>
              </View>
              <View style={styles.prayerRight}>
                <PrayerProgressRing
                  completed={completedCount}
                  total={totalPrayers}
                  size={52}
                  primaryColor={C.primary}
                  goldColor={C.gold}
                />
                <View style={styles.ringOverlay}>
                  <Text style={styles.ringOverlayText}>{completedCount}/{totalPrayers}</Text>
                </View>
              </View>
            </View>
            <View style={styles.prayerRow}>
              {prayerList.map((p) => {
                const isActive = p.minutes <= currentMins &&
                  (prayerList.findIndex(pp => pp.minutes > currentMins) === -1 ||
                   prayerList.findIndex(pp => pp.minutes > currentMins) > prayerList.indexOf(p));
                return (
                  <View key={p.name} style={[styles.prayerTimeItem, isActive && styles.prayerTimeItemActive]}>
                    <Text style={[styles.prayerTimeName, isActive && { color: C.goldLight, fontWeight: '700' }]}>{p.displayName}</Text>
                    <Text style={[styles.prayerTimeValue, isActive && { color: '#fff' }]}>{p.time}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Daily Prayer Tracker */}
        <View style={[styles.trackerCard, { backgroundColor: C.card, borderColor: C.border }]}>
          <View style={styles.trackerHeader}>
            <View>
              <Text style={[styles.trackerTitle, { color: C.text }]}>G{'\u00FC'}nl{'\u00FC'}k Namazlar{'\u0131'}m</Text>
              <Text style={[styles.trackerSubtitle, { color: C.textMuted }]}>
                {completedCount}/{totalPrayers} namaz k{'\u0131'}l{'\u0131'}nd{'\u0131'}
              </Text>
            </View>
            <View style={styles.progressRingWrapper}>
              <PrayerProgressRing
                completed={completedCount}
                total={totalPrayers}
                size={62}
                primaryColor={C.primary}
                goldColor={C.gold}
              />
              <View style={styles.ringCenter}>
                <Text style={[styles.ringCount, { color: C.gold }]}>{completedCount}</Text>
                <Text style={[styles.ringTotal, { color: C.textMuted }]}>/{totalPrayers}</Text>
              </View>
            </View>
          </View>

          {/* Single-row prayer buttons */}
          <View style={[styles.prayerCheckRow, { borderTopWidth: 1, borderTopColor: C.divider }]}>
            {DAILY_PRAYER_LIST.map((prayer) => {
              const isChecked = dailyRecord?.prayers[prayer.key] ?? false;
              return (
                <TouchableOpacity
                  key={prayer.key}
                  style={styles.prayerPill}
                  onPress={() => handleTogglePrayer(prayer.key, isChecked)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.prayerPillInner,
                    { borderColor: isChecked ? C.primary : C.border },
                    isChecked && { backgroundColor: C.primary },
                  ]}>
                    <Text style={styles.prayerPillIcon}>{prayer.icon}</Text>
                    <Text style={[
                      styles.prayerPillLabel,
                      { color: isChecked ? '#fff' : C.text },
                    ]}>
                      {prayer.label}
                    </Text>
                    {isChecked && (
                      <Ionicons name="checkmark-circle" size={12} color="rgba(255,255,255,0.8)" />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {completedCount === totalPrayers && !showCelebration && (
            <View style={[styles.allDoneBanner, { backgroundColor: C.primaryBg }]}>
              <Text style={[styles.allDoneText, { color: C.primary }]}>
                {'\u2728'} Ma{'\u015F'}allah! Bug{'\u00FC'}n{'\u00FC'}n t{'\u00FC'}m namazlar{'\u0131'} k{'\u0131'}l{'\u0131'}nd{'\u0131'}
              </Text>
            </View>
          )}
        </View>

        {/* Daily Cards */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>G{'\u00FC'}n{'\u00FC'}n Rehberi</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
            {/* Günün İsmi */}
            {widgetSettings.showNameWidget && (
              <View style={[styles.dailyCard, { backgroundColor: C.primary }]}>
                <View style={styles.dailyCardHeader}>
                  <View style={[styles.dailyCardBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <Text style={styles.dailyCardBadgeText}>{'Günün İsmi'}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.cardShareBtn}
                    onPress={() => Share.share({ message: `${todayName.arabic}\n${todayName.turkish} — ${todayName.meaning}\n\n${todayName.description}\n\nKalp Kıblesi` })}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="share-outline" size={16} color="rgba(255,255,255,0.8)" />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.nameArabic, { color: C.goldLight }]}>{todayName.arabic}</Text>
                <Text style={styles.nameTurkish}>{todayName.turkish}</Text>
                <Text style={[styles.nameMeaning, { color: C.goldLight }]}>{todayName.meaning}</Text>
                <Text style={styles.nameDesc} numberOfLines={3}>{todayName.description}</Text>
              </View>
            )}

            {/* Günün Duası */}
            {widgetSettings.showDuaWidget && (
              <View style={[styles.dailyCard, { backgroundColor: C.primaryDark }]}>
                <View style={styles.dailyCardHeader}>
                  <View style={[styles.dailyCardBadge, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
                    <Text style={styles.dailyCardBadgeText}>{'Günün Duası'}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.cardShareBtn}
                    onPress={() => Share.share({ message: `${todayDua.title}\n\n${todayDua.arabic}\n\n${todayDua.turkish}\n\n${todayDua.when}\n\nKalp Kıblesi` })}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="share-outline" size={16} color="rgba(255,255,255,0.7)" />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.duaArabic, { color: C.goldLight }]}>{todayDua.arabic}</Text>
                <Text style={styles.duaTurkish}>{todayDua.turkish}</Text>
                <View style={styles.duaWhenBadge}>
                  <Ionicons name="time-outline" size={12} color={C.gold} />
                  <Text style={[styles.duaWhen, { color: C.goldLight }]}>{todayDua.when}</Text>
                </View>
              </View>
            )}

            {/* Günlük Bilgi — same theme color as Günün İsmi */}
            <View style={[styles.dailyCard, { backgroundColor: C.primary }]}>
              <View style={styles.dailyCardHeader}>
                <View style={[styles.dailyCardBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <Text style={styles.dailyCardBadgeText}>{'Günlük Bilgi'}</Text>
                </View>
                <TouchableOpacity
                  style={styles.cardShareBtn}
                  onPress={() => Share.share({ message: `${todayFact.title}\n\n${todayFact.content}\n\nKalp Kıblesi` })}
                  activeOpacity={0.7}
                >
                  <Ionicons name="share-outline" size={16} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </View>
              <Text style={[styles.factCategory, { color: C.goldLight }]}>{todayFact.category}</Text>
              <Text style={[styles.factTitle, { color: '#fff' }]}>{todayFact.title}</Text>
              <Text style={[styles.factContent, { color: 'rgba(255,255,255,0.8)' }]}>{todayFact.content}</Text>
            </View>
          </ScrollView>
        </View>

        {/* Quick Tools */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: C.text }]}>H{'\u0131'}zl{'\u0131'} Eri{'\u015F'}im</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/tools')}>
              <Text style={[styles.seeAll, { color: C.primary }]}>T{'\u00FC'}m{'\u00FC'} {'\u2192'}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.quickTools}>
            {QUICK_TOOLS.map((tool) => (
              <TouchableOpacity
                key={tool.id}
                style={styles.quickTool}
                onPress={() => router.push(tool.route as never)}
              >
                <View style={[styles.quickToolIcon, { backgroundColor: tool.color }, Shadow.sm]}>
                  <Ionicons name={tool.icon as keyof typeof Ionicons.glyphMap} size={24} color="#fff" />
                </View>
                <Text style={[styles.quickToolLabel, { color: C.textLight }]}>{tool.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Kalp Kıblesi AI Banner */}
        <TouchableOpacity
          style={[styles.aiBanner, { backgroundColor: C.card, borderColor: C.gold }]}
          onPress={() => router.push('/haci-ai')}
        >
          <View style={styles.aiBannerContent}>
            <View style={[styles.aiIconWrapper, { backgroundColor: C.goldBg }]}>
              <Ionicons name="sparkles" size={28} color={C.gold} />
            </View>
            <View style={styles.aiBannerText}>
              <Text style={[styles.aiBannerTitle, { color: C.text }]}>Kalp Kıblesi AI</Text>
              <Text style={[styles.aiBannerSub, { color: C.textMuted }]}>{'\u0130'}slami sorular{'\u0131'}n{'\u0131'}z i{'\u00E7'}in yapay zeka asistan{'\u0131'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={C.primary} />
          </View>
        </TouchableOpacity>

        {/* Supporter / Remove Ads Banner — only shown to free users */}
        {!isSupporter && (
          <TouchableOpacity
            style={[styles.premiumBanner, { backgroundColor: '#1B6B4A', borderColor: '#C9A84C', borderWidth: 2 }]}
            onPress={() => router.push('/premium')}
          >
            <Text style={styles.premiumStar}>{'✨'}</Text>
            <View style={styles.premiumText}>
              <Text style={[styles.premiumTitle, { color: '#fff' }]}>Reklamları Kaldır</Text>
              <Text style={[styles.premiumSub, { color: 'rgba(255,255,255,0.75)' }]}>Destekçi olun · Reklamsız & sınırsız AI</Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={26} color="#C9A84C" />
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Banner Ad at Bottom */}
      <BannerAd />

      {/* Interstitial Ad Overlay */}
      <InterstitialAdOverlay visible={showAd} onClose={closeAd} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerLeft: { flex: 1 },
  appName: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 2,
  },
  greetingSub: { fontSize: 13 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Widget Section
  widgetsSection: {
    paddingHorizontal: 20,
    marginTop: 12,
    gap: 10,
  },
  prayerCard: {
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 20,
    overflow: 'hidden',
    ...Shadow.lg,
  },
  prayerCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 2,
  },
  prayerRight: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOverlayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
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
  prayerTimeValue: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  // Tracker
  trackerCard: {
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  trackerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingBottom: 12,
  },
  trackerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  trackerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  progressRingWrapper: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  ringCount: {
    fontSize: 16,
    fontWeight: '800',
  },
  ringTotal: {
    fontSize: 10,
    fontWeight: '600',
  },
  // Single-row prayer pills
  prayerCheckRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  prayerPill: {
    flex: 1,
  },
  prayerPillInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 2,
  },
  prayerPillIcon: {
    fontSize: 16,
  },
  prayerPillLabel: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  allDoneText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  allDoneBanner: {
    margin: 12,
    marginTop: 0,
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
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
    marginBottom: 14,
  },
  seeAll: {
    fontSize: 13,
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
  dailyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dailyCardBadge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dailyCardBadgeText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  cardShareBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameArabic: {
    fontSize: 28,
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
    fontWeight: '500',
  },
  factCategory: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  factTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  factContent: {
    fontSize: 13,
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
  },
  quickToolLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  aiBanner: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    borderWidth: 1.5,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBannerText: { flex: 1 },
  aiBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  aiBannerSub: { fontSize: 12 },
  premiumBanner: {
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...Shadow.sm,
  },
  premiumStar: { fontSize: 26 },
  premiumText: { flex: 1 },
  premiumTitle: { fontSize: 15, fontWeight: '700' },
  premiumSub: { fontSize: 12, marginTop: 2 },
});
