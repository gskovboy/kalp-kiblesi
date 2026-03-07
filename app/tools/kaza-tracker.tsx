import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { KAZA_PRAYERS } from '@/constants/islamicData';

const STORAGE_KEY = '@islamimate_kaza';

interface KazaCounts {
  [prayer: string]: number;
}

const STATIC_PRAYER_COLORS: { [key: string]: string } = {
  Sabah: '#3A7BD5',
  'Öğle': '#E07B39',
  'İkindi': '#D4A017',
  'Akşam': '#D94F4F',
  'Yatsı': '#6B48C8',
};

export default function KazaTrackerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [counts, setCounts] = useState<KazaCounts>(
    Object.fromEntries(KAZA_PRAYERS.map((p) => [p, 0]))
  );

  const PRAYER_COLORS: { [key: string]: string } = useMemo(
    () => ({
      ...STATIC_PRAYER_COLORS,
      Vitir: C.primary,
    }),
    [C.primary]
  );

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((val) => {
      if (val) {
        try {
          setCounts(JSON.parse(val));
        } catch {}
      }
    });
  }, []);

  const save = async (newCounts: KazaCounts) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newCounts));
  };

  const increment = (prayer: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newCounts = { ...counts, [prayer]: (counts[prayer] || 0) + 1 };
    setCounts(newCounts);
    save(newCounts);
  };

  const decrement = (prayer: string) => {
    if (counts[prayer] <= 0) return;
    Haptics.selectionAsync();
    const newCounts = { ...counts, [prayer]: counts[prayer] - 1 };
    setCounts(newCounts);
    save(newCounts);
  };

  const handleReset = () => {
    Alert.alert('Tüm Kayıtları Sıfırla', 'Tüm kaza namazı kayıtları silinecek. Devam etmek istiyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sıfırla',
        style: 'destructive',
        onPress: async () => {
          const empty = Object.fromEntries(KAZA_PRAYERS.map((p) => [p, 0]));
          setCounts(empty);
          await save(empty);
        },
      },
    ]);
  };

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const maxCount = Math.max(...Object.values(counts), 1);

  return (
    <View style={[styles.container, { backgroundColor: C.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.card }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Kaza Takibi</Text>
        <TouchableOpacity style={[styles.resetBtn, { backgroundColor: C.card }]} onPress={handleReset}>
          <Ionicons name="refresh-outline" size={20} color={C.error} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Total Summary */}
        <View style={[styles.summaryCard, { backgroundColor: C.primary }]}>
          <Text style={styles.summaryTitle}>Toplam Kaza Namazı</Text>
          <Text style={styles.summaryTotal}>{total}</Text>
          <Text style={styles.summarySubtitle}>
            {total === 0 ? 'Tüm namazlarınız tamam!' : `${total} vakit kaza namazınız var`}
          </Text>
          {/* Progress Bars */}
          <View style={styles.progressBars}>
            {KAZA_PRAYERS.map((prayer) => (
              <View key={prayer} style={styles.progressBarRow}>
                <Text style={styles.progressBarLabel}>{prayer}</Text>
                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${(counts[prayer] / maxCount) * 100}%`,
                        backgroundColor: PRAYER_COLORS[prayer] || C.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.progressBarCount}>{counts[prayer]}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Prayer Cards */}
        <Text style={[styles.sectionTitle, { color: C.text }]}>Vakit Takibi</Text>
        {KAZA_PRAYERS.map((prayer) => (
          <View key={prayer} style={[styles.prayerCard, { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={[styles.prayerDot, { backgroundColor: PRAYER_COLORS[prayer] || C.primary }]} />
            <View style={styles.prayerInfo}>
              <Text style={[styles.prayerName, { color: C.text }]}>{prayer} Namazı</Text>
              <Text style={[styles.prayerCount, { color: C.textMuted }]}>
                {counts[prayer] === 0 ? 'Tamam' : `${counts[prayer]} vakit kaza`}
              </Text>
            </View>
            <View style={styles.counterControls}>
              <TouchableOpacity
                style={[styles.counterBtn, styles.decrementBtn]}
                onPress={() => decrement(prayer)}
                disabled={counts[prayer] <= 0}
              >
                <Ionicons name="remove" size={20} color={counts[prayer] <= 0 ? C.border : C.error} />
              </TouchableOpacity>
              <View style={[styles.countBox, { backgroundColor: C.background }]}>
                <Text style={[styles.countBoxText, { color: C.text }]}>{counts[prayer]}</Text>
              </View>
              <TouchableOpacity style={[styles.counterBtn, styles.incrementBtn, { backgroundColor: C.primary }]} onPress={() => increment(prayer)}>
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {/* Info Banner */}
        <View style={[styles.infoBanner, { backgroundColor: C.green50, borderColor: C.green100 }]}>
          <Ionicons name="information-circle-outline" size={18} color={C.primary} />
          <Text style={[styles.infoText, { color: C.primaryDark }]}>
            Kaza namazları, kılınmayan namazların sonradan telafi edilmesidir. Her fırsatta kılmaya çalışın.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  resetBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  scrollContent: { padding: 20, gap: 12 },
  summaryCard: { borderRadius: 20, padding: 20, ...Shadow.md, marginBottom: 8 },
  summaryTitle: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  summaryTotal: { fontSize: 52, fontWeight: '800', color: '#fff', marginVertical: 4 },
  summarySubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginBottom: 16 },
  progressBars: { gap: 10 },
  progressBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressBarLabel: { width: 50, fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
  progressBarTrack: { flex: 1, height: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 4 },
  progressBarCount: { width: 30, fontSize: 12, color: '#fff', fontWeight: '600', textAlign: 'right' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 8 },
  prayerCard: {
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    ...Shadow.sm,
    borderWidth: 1,
  },
  prayerDot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  prayerInfo: { flex: 1 },
  prayerName: { fontSize: 16, fontWeight: '700' },
  prayerCount: { fontSize: 12, marginTop: 2 },
  counterControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  counterBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  decrementBtn: { backgroundColor: '#FDEEEE', borderWidth: 1, borderColor: '#F5C5C5' },
  incrementBtn: {},
  countBox: { minWidth: 42, alignItems: 'center', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 6 },
  countBoxText: { fontSize: 18, fontWeight: '800' },
  infoBanner: { flexDirection: 'row', gap: 10, borderRadius: 14, padding: 14, borderWidth: 1, marginTop: 8 },
  infoText: { flex: 1, fontSize: 13, lineHeight: 20 },
});
