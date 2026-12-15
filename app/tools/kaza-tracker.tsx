import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { KAZA_PRAYERS } from '@/constants/islamicData';

const STORAGE_KEY = '@nuryolu_kaza_v2';

interface KazaData {
  targets: { [prayer: string]: number };
  completed: { [prayer: string]: number };
}

const STATIC_PRAYER_COLORS: { [key: string]: string } = {
  Sabah: '#3A7BD5',
  'Öğle': '#E07B39',
  'İkindi': '#D4A017',
  'Akşam': '#D94F4F',
  'Yatsı': '#6B48C8',
};

const MOTIVATION_MESSAGES = [
  "Azimle devam ediyorsunuz, Rabbim kabul etsin! 🤲",
  "Namaz dinin direğidir, bir borçtan daha kurtuldunuz. Maşallah! ✨",
  "Rabbine bir adım daha yaklaştın. Tebrikler! 🌿",
  "Söz verdiğin gibi borcunu eda ettin. Allah razı olsun. ❤️",
];

export default function KazaTrackerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();

  const [data, setData] = useState<KazaData>({
    targets: Object.fromEntries(KAZA_PRAYERS.map((p) => [p, 0])),
    completed: Object.fromEntries(KAZA_PRAYERS.map((p) => [p, 0])),
  });

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingPrayer, setEditingPrayer] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  // Motivation Modal State
  const [motivationVisible, setMotivationVisible] = useState(false);
  const [completedPrayer, setCompletedPrayer] = useState('');
  const [randomMessage, setRandomMessage] = useState('');

  const PRAYER_COLORS: { [key: string]: string } = useMemo(
    () => ({
      ...STATIC_PRAYER_COLORS,
      Vitir: C.primary,
    }),
    [C.primary]
  );

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const val = await AsyncStorage.getItem(STORAGE_KEY);
      if (val) {
        setData(JSON.parse(val));
      }
    } catch {}
  };

  const save = async (newData: KazaData) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
  };

  const incrementCompleted = (prayer: string) => {
    const target = data.targets[prayer] || 0;
    const current = data.completed[prayer] || 0;

    if (target > 0 && current >= target) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    const nextCompleted = current + 1;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const newData = {
      ...data,
      completed: { ...data.completed, [prayer]: nextCompleted },
    };
    setData(newData);
    save(newData);

    // If target reached exactly now
    if (target > 0 && nextCompleted === target) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCompletedPrayer(prayer);
      setRandomMessage(MOTIVATION_MESSAGES[Math.floor(Math.random() * MOTIVATION_MESSAGES.length)]);
      setMotivationVisible(true);
    }
  };

  const decrementCompleted = (prayer: string) => {
    const current = data.completed[prayer] || 0;
    if (current <= 0) return;

    Haptics.selectionAsync();
    const newData = {
      ...data,
      completed: { ...data.completed, [prayer]: current - 1 },
    };
    setData(newData);
    save(newData);
  };

  const handleSetTarget = (prayer: string) => {
    setEditingPrayer(prayer);
    setEditValue(data.targets[prayer].toString());
    setEditModalVisible(true);
  };

  const saveTarget = () => {
    if (!editingPrayer) return;
    const val = parseInt(editValue, 10) || 0;
    const newData = {
      ...data,
      targets: { ...data.targets, [editingPrayer]: val },
    };
    setData(newData);
    save(newData);
    setEditModalVisible(false);
    setEditingPrayer(null);
  };

  const handleReset = () => {
    Alert.alert('Sıfırla', 'Tüm kaza verileriniz silinecek. Emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sıfırla',
        style: 'destructive',
        onPress: async () => {
          const empty: KazaData = {
            targets: Object.fromEntries(KAZA_PRAYERS.map((p) => [p, 0])),
            completed: Object.fromEntries(KAZA_PRAYERS.map((p) => [p, 0])),
          };
          setData(empty);
          await save(empty);
        },
      },
    ]);
  };

  const totalRemaining = KAZA_PRAYERS.reduce((acc, p) => {
    const rem = (data.targets[p] || 0) - (data.completed[p] || 0);
    return acc + (rem > 0 ? rem : 0);
  }, 0);

  const totalTarget = Object.values(data.targets).reduce((a, b) => a + b, 0);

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
        {/* Total Summary Card with Multi-Progress Bar */}
        <View style={[styles.summaryCard, { backgroundColor: C.primary }]}>
          <View style={styles.summaryHeader}>
            <View>
              <Text style={styles.summaryTitle}>Toplam Kalan Borç</Text>
              <Text style={styles.summaryTotal}>{totalRemaining}</Text>
            </View>
            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeText}>Vakit Bazlı Takip</Text>
            </View>
          </View>

          {/* Multi-segmented Progress Bar */}
          <View style={styles.multiProgressContainer}>
            <View style={styles.multiProgressBarTrack}>
              {KAZA_PRAYERS.map((prayer) => {
                const target = data.targets[prayer] || 0;
                const completed = data.completed[prayer] || 0;
                const weight = totalTarget > 0 ? (target / totalTarget) * 100 : 0;
                const progressInSegment = target > 0 ? (completed / target) : 0;

                if (weight === 0) return null;

                return (
                  <View key={prayer} style={{ width: `${weight}%`, height: '100%', flexDirection: 'row' }}>
                    <View
                      style={{
                        width: `${progressInSegment * 100}%`,
                        height: '100%',
                        backgroundColor: PRAYER_COLORS[prayer],
                        opacity: 1
                      }}
                    />
                    <View
                      style={{
                        flex: 1,
                        height: '100%',
                        backgroundColor: PRAYER_COLORS[prayer],
                        opacity: 0.2
                      }}
                    />
                  </View>
                );
              })}
              {totalTarget === 0 && (
                <View style={{ flex: 1, height: '100%', backgroundColor: 'rgba(255,255,255,0.2)' }} />
              )}
            </View>
          </View>

          {/* Legend for Multi-Progress Bar */}
          <View style={styles.legendContainer}>
            {KAZA_PRAYERS.map((prayer) => {
              const target = data.targets[prayer] || 0;
              const completed = data.completed[prayer] || 0;
              const remaining = target - completed > 0 ? target - completed : 0;
              if (target === 0) return null;

              return (
                <View key={prayer} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: PRAYER_COLORS[prayer] }]} />
                  <Text style={styles.legendText}>{prayer}: {remaining}</Text>
                </View>
              );
            })}
          </View>

          <Text style={styles.summarySubtitle}>
            {totalTarget === 0
              ? 'Lütfen aşağıdaki vakitlerden borç miktarınızı girin.'
              : totalRemaining === 0
                ? 'Maşallah! Tüm kaza borçlarınızı tamamladınız. 🎉'
                : 'Renkli alanlar tamamlanan, şeffaf alanlar kalan borçları temsil eder.'}
          </Text>
        </View>

        {/* Prayer List */}
        <View style={styles.listHeader}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>Vakitler</Text>
          <Text style={[styles.sectionSubtitle, { color: C.textMuted }]}>
            {'Borç miktarını girmek için "Hedef" kısmına dokunun'}
          </Text>
        </View>

        {KAZA_PRAYERS.map((prayer) => {
          const target = data.targets[prayer] || 0;
          const completed = data.completed[prayer] || 0;
          const remaining = target - completed > 0 ? target - completed : 0;
          const itemProgress = target > 0 ? (completed / target) * 100 : 0;

          return (
            <View key={prayer} style={[styles.prayerCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.prayerCardMain}>
                <View style={[styles.prayerDot, { backgroundColor: PRAYER_COLORS[prayer] || C.primary }]} />
                <View style={styles.prayerInfo}>
                  <Text style={[styles.prayerName, { color: C.text }]}>{prayer} Namazı</Text>
                  <TouchableOpacity onPress={() => handleSetTarget(prayer)} style={styles.targetBadge}>
                    <Text style={[styles.targetBadgeText, { color: C.primary }]}>
                      Hedef: {target}
                    </Text>
                    <Ionicons name="pencil" size={10} color={C.primary} style={{ marginLeft: 4 }} />
                  </TouchableOpacity>
                </View>

                <View style={styles.counterControls}>
                  <TouchableOpacity
                    style={[styles.counterBtn, styles.decrementBtn]}
                    onPress={() => decrementCompleted(prayer)}
                    disabled={completed <= 0}
                  >
                    <Ionicons name="remove" size={20} color={completed <= 0 ? C.border : C.error} />
                  </TouchableOpacity>

                  <View style={[styles.countDisplay]}>
                    <Text style={[styles.completedText, { color: C.text }]}>{completed}</Text>
                    <Text style={[styles.remainingText, { color: C.textMuted }]}>/ {target}</Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.counterBtn, styles.incrementBtn, { backgroundColor: C.primary }]}
                    onPress={() => incrementCompleted(prayer)}
                  >
                    <Ionicons name="add" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Individual Progress Bar */}
              {target > 0 && (
                <View style={styles.itemProgressContainer}>
                  <View style={[styles.itemProgressTrack, { backgroundColor: C.border }]}>
                    <View
                      style={[
                        styles.itemProgressFill,
                        { width: `${itemProgress}%`, backgroundColor: PRAYER_COLORS[prayer] || C.primary }
                      ]}
                    />
                  </View>
                  <Text style={[styles.itemRemainingText, { color: remaining === 0 ? C.primary : C.textMuted }]}>
                    {remaining === 0 ? 'Tamamlandı' : `${remaining} borç kaldı`}
                  </Text>
                </View>
              )}
            </View>
          );
        })}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Target Edit Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: C.card }]}>
            <Text style={[styles.modalTitle, { color: C.text }]}>{editingPrayer} Kaza Borcu</Text>
            <Text style={[styles.modalSubtitle, { color: C.textMuted }]}>Toplam kaç vakit borcunuz var?</Text>

            <TextInput
              style={[styles.modalInput, { color: C.text, borderColor: C.border, backgroundColor: C.background }]}
              value={editValue}
              onChangeText={setEditValue}
              keyboardType="number-pad"
              autoFocus
              selectTextOnFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.border }]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={[styles.modalBtnText, { color: C.text }]}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.primary }]}
                onPress={saveTarget}
              >
                <Text style={[styles.modalBtnText, { color: '#fff' }]}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Motivation Modal */}
      <Modal
        visible={motivationVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMotivationVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: C.card, alignItems: 'center' }]}>
            <View style={[styles.iconCircle, { backgroundColor: C.primary + '20' }]}>
              <Ionicons name="sparkles" size={40} color={C.primary} />
            </View>
            <Text style={[styles.modalTitle, { color: C.text, marginTop: 16 }]}>Tebrikler!</Text>
            <Text style={[styles.motivationMainText, { color: C.primary }]}>
              {completedPrayer} namazı borçlarınız bitti.
            </Text>
            <Text style={[styles.modalSubtitle, { color: C.textMuted, marginTop: 12, lineHeight: 22 }]}>
              {randomMessage}
            </Text>

            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: C.primary, width: '100%', marginTop: 12 }]}
              onPress={() => setMotivationVisible(false)}
            >
              <Text style={[styles.modalBtnText, { color: '#fff' }]}>Âmîn, Devam Et</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  resetBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  scrollContent: { padding: 20, gap: 16 },

  // Summary Card
  summaryCard: { borderRadius: 24, padding: 20, ...Shadow.md },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  summaryTitle: { fontSize: 13, color: 'rgba(255,255,255,0.7)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  summaryTotal: { fontSize: 42, fontWeight: '800', color: '#fff', marginTop: 4 },
  summaryBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  summaryBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  // Multi-Progress Bar
  multiProgressContainer: { height: 12, marginBottom: 16 },
  multiProgressBarTrack: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },

  legendContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  legendDot: { width: 6, height: 6, borderRadius: 3 },
  legendText: { color: 'rgba(255,255,255,0.9)', fontSize: 10, fontWeight: '600' },

  summarySubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: '500', fontStyle: 'italic' },

  // List section
  listHeader: { marginBottom: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  sectionSubtitle: { fontSize: 12, marginTop: 2 },

  prayerCard: {
    borderRadius: 20,
    padding: 16,
    ...Shadow.sm,
    borderWidth: 1,
  },
  prayerCardMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prayerDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  prayerInfo: { flex: 1 },
  prayerName: { fontSize: 15, fontWeight: '700' },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    backgroundColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start'
  },
  targetBadgeText: { fontSize: 11, fontWeight: '600' },

  counterControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  counterBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  decrementBtn: { backgroundColor: '#FDEEEE', borderWidth: 1, borderColor: '#F5C5C5' },
  incrementBtn: { ...Shadow.sm },
  countDisplay: { alignItems: 'center', minWidth: 50 },
  completedText: { fontSize: 18, fontWeight: '800' },
  remainingText: { fontSize: 11, marginTop: -2 },

  itemProgressContainer: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemProgressTrack: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  itemProgressFill: { height: '100%', borderRadius: 3 },
  itemRemainingText: { fontSize: 11, fontWeight: '600', minWidth: 80, textAlign: 'right' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 40 },
  modalContent: { width: '100%', borderRadius: 24, padding: 24, ...Shadow.lg },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  modalSubtitle: { fontSize: 14, textAlign: 'center' },
  modalInput: { width: '100%', height: 56, borderRadius: 16, borderWidth: 1, textAlign: 'center', fontSize: 24, fontWeight: '700', marginBottom: 24 },
  modalButtons: { flexDirection: 'row', gap: 12, width: '100%' },
  modalBtn: { flex: 1, height: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  modalBtnText: { fontSize: 15, fontWeight: '700' },

  // Motivation specific
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  motivationMainText: { fontSize: 18, fontWeight: '700', marginTop: 8, textAlign: 'center' },
});
