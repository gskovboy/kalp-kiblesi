import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Vibration,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Shadow } from '@/constants/theme';
import { ZIKIR_PHRASES } from '@/constants/islamicData';
import Svg, { Circle } from 'react-native-svg';

const PRESET_GOALS = [33, 99, 100, 1000];

function CircularProgress({ count, goal }: { count: number; goal: number }) {
  const size = 220;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = goal > 0 ? Math.min(count / goal, 1) : 0;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <Svg width={size} height={size} style={styles.progressSvg}>
      {/* Background circle */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={Colors.green100}
        strokeWidth={strokeWidth}
        fill="none"
      />
      {/* Progress circle */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={Colors.primary}
        strokeWidth={strokeWidth}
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

export default function ZikirmatikScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [goal, setGoal] = useState(33);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [customGoal, setCustomGoal] = useState('');
  const [sessions, setSessions] = useState(0);

  const phrase = ZIKIR_PHRASES[phraseIndex];

  const handleTap = useCallback(() => {
    if (hapticEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setCount((prev) => {
      const next = prev + 1;
      if (next >= goal) {
        setTimeout(() => {
          if (hapticEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
          Vibration.vibrate([0, 200, 100, 200]);
        }, 100);
        setSessions((s) => s + 1);
        return 0;
      }
      return next;
    });
  }, [hapticEnabled, goal]);

  const handleReset = () => {
    Alert.alert('Sıfırla', 'Sayacı sıfırlamak istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sıfırla', style: 'destructive', onPress: () => { setCount(0); setSessions(0); } },
    ]);
  };

  const handleSetGoal = (g: number) => {
    setGoal(g);
    setCount(0);
    setShowGoalModal(false);
  };

  const handleCustomGoal = () => {
    const g = parseInt(customGoal, 10);
    if (!g || g < 1) { Alert.alert('Hata', 'Geçerli bir sayı girin.'); return; }
    handleSetGoal(g);
    setCustomGoal('');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Zikirmatik</Text>
        <TouchableOpacity
          style={[styles.hapticBtn, hapticEnabled && styles.hapticBtnActive]}
          onPress={() => setHapticEnabled((v) => !v)}
        >
          <Ionicons name={hapticEnabled ? 'phone-portrait' : 'phone-portrait-outline'} size={18} color={hapticEnabled ? Colors.primary : Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Zikir Phrase Selector */}
      <View style={styles.phraseSelector}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.phraseScroll}>
          {ZIKIR_PHRASES.map((p, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.phraseChip, i === phraseIndex && styles.phraseChipActive]}
              onPress={() => { setPhraseIndex(i); setCount(0); }}
            >
              <Text style={[styles.phraseChipText, i === phraseIndex && styles.phraseChipTextActive]}>
                {p.turkish}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Main Counter */}
      <View style={styles.counterArea}>
        <View style={styles.progressContainer}>
          <CircularProgress count={count} goal={goal} />
          <View style={styles.counterInner}>
            <Text style={styles.countNumber}>{count}</Text>
            <Text style={styles.goalText}>/ {goal}</Text>
            {sessions > 0 && (
              <View style={styles.sessionBadge}>
                <Text style={styles.sessionBadgeText}>{sessions}x</Text>
              </View>
            )}
          </View>
        </View>

        <Text style={styles.arabicPhrase}>{phrase.arabic}</Text>
        <Text style={styles.turkishPhrase}>{phrase.turkish}</Text>
        <Text style={styles.virtueText}>{phrase.virtue}</Text>
      </View>

      {/* Tap Button */}
      <TouchableOpacity style={styles.tapButton} onPress={handleTap} activeOpacity={0.8}>
        <Text style={styles.tapButtonText}>Dokunun</Text>
        <Text style={styles.tapButtonSub}>{goal - count} kaldı</Text>
      </TouchableOpacity>

      {/* Action Row */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleReset}>
          <Ionicons name="refresh-outline" size={20} color={Colors.error} />
          <Text style={[styles.actionBtnText, { color: Colors.error }]}>Sıfırla</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => setShowGoalModal(true)}>
          <Ionicons name="flag-outline" size={20} color={Colors.primary} />
          <Text style={[styles.actionBtnText, { color: Colors.primary }]}>Hedef: {goal}</Text>
        </TouchableOpacity>
      </View>

      {/* Goal Modal */}
      <Modal visible={showGoalModal} animationType="fade" transparent onRequestClose={() => setShowGoalModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.goalModal}>
            <Text style={styles.goalModalTitle}>Hedef Belirle</Text>
            <View style={styles.presetGoals}>
              {PRESET_GOALS.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.presetBtn, goal === g && styles.presetBtnActive]}
                  onPress={() => handleSetGoal(g)}
                >
                  <Text style={[styles.presetBtnText, goal === g && styles.presetBtnTextActive]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.customGoalRow}>
              <TextInput
                style={styles.customGoalInput}
                placeholder="Özel hedef..."
                value={customGoal}
                onChangeText={setCustomGoal}
                keyboardType="number-pad"
                placeholderTextColor={Colors.textMuted}
              />
              <TouchableOpacity style={styles.customGoalBtn} onPress={handleCustomGoal}>
                <Text style={styles.customGoalBtnText}>Belirle</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowGoalModal(false)}>
              <Text style={styles.cancelBtnText}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: Colors.text },
  hapticBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  hapticBtnActive: { backgroundColor: Colors.green50 },
  phraseSelector: { paddingVertical: 12 },
  phraseScroll: { paddingHorizontal: 20, gap: 8 },
  phraseChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  phraseChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  phraseChipText: { fontSize: 13, color: Colors.textLight, fontWeight: '500' },
  phraseChipTextActive: { color: '#fff', fontWeight: '700' },
  counterArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  progressContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  progressSvg: {},
  counterInner: { position: 'absolute', alignItems: 'center' },
  countNumber: { fontSize: 56, fontWeight: '800', color: Colors.primary, lineHeight: 68 },
  goalText: { fontSize: 16, color: Colors.textMuted, fontWeight: '600' },
  sessionBadge: { backgroundColor: Colors.gold, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, marginTop: 6 },
  sessionBadgeText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  arabicPhrase: { fontSize: 32, color: Colors.text, fontWeight: '600', marginBottom: 8 },
  turkishPhrase: { fontSize: 18, color: Colors.primary, fontWeight: '700', marginBottom: 6 },
  virtueText: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', maxWidth: 260, lineHeight: 20 },
  tapButton: {
    marginHorizontal: 24,
    backgroundColor: Colors.primary,
    borderRadius: 24,
    paddingVertical: 22,
    alignItems: 'center',
    ...Shadow.lg,
    marginBottom: 16,
  },
  tapButtonText: { fontSize: 22, fontWeight: '800', color: '#fff' },
  tapButtonSub: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  actionRow: { flexDirection: 'row', justifyContent: 'center', gap: 24, marginBottom: 16, paddingHorizontal: 24 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.card, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12, ...Shadow.sm, borderWidth: 1, borderColor: Colors.border },
  actionBtnText: { fontSize: 14, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, alignItems: 'center', justifyContent: 'center' },
  goalModal: { backgroundColor: Colors.card, borderRadius: 24, padding: 24, width: '85%', gap: 16 },
  goalModalTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  presetGoals: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  presetBtn: { flex: 1, backgroundColor: Colors.background, borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 2, borderColor: Colors.border },
  presetBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.green50 },
  presetBtnText: { fontSize: 16, fontWeight: '700', color: Colors.text },
  presetBtnTextActive: { color: Colors.primary },
  customGoalRow: { flexDirection: 'row', gap: 10 },
  customGoalInput: { flex: 1, backgroundColor: Colors.background, borderRadius: 12, padding: 14, fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border },
  customGoalBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  customGoalBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  cancelBtn: { alignItems: 'center', paddingVertical: 8 },
  cancelBtnText: { fontSize: 14, color: Colors.textMuted, fontWeight: '500' },
});
