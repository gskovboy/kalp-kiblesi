import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Vibration,
  ScrollView,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { ZIKIR_PHRASES } from '@/constants/islamicData';
import { incrementZikirTotal } from '@/lib/spiritualStats';
import Svg, { Circle } from 'react-native-svg';

const PRESET_GOALS = [33, 99, 100, 1000];

export default function ZikirmatikScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [count, setCount] = useState(0);
  const [goal, setGoal] = useState(33);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [customGoal, setCustomGoal] = useState('');
  const [sessions, setSessions] = useState(0);

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const phrase = ZIKIR_PHRASES[phraseIndex];

  const handleTapPressIn = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handleTapPressOut = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handleTap = useCallback(() => {
    if (hapticEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    incrementZikirTotal(1);
    setCount((prev) => {
      const next = prev + 1;
      if (next >= goal) {
        setTimeout(() => {
          if (hapticEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Vibration.vibrate([0, 200, 100, 200]);
          }
        }, 100);
        setSessions((s) => s + 1);
        return 0;
      }
      return next;
    });
  }, [hapticEnabled, goal]);

  const handleReset = () => {
    Alert.alert('Sifirla', 'Sayaci sifirlamak istediginize emin misiniz?', [
      { text: 'Vazgec', style: 'cancel' },
      { text: 'Sifirla', style: 'destructive', onPress: () => { setCount(0); setSessions(0); } },
    ]);
  };

  const handleSetGoal = (g: number) => {
    setGoal(g);
    setCount(0);
    setShowGoalModal(false);
  };

  const handleCustomGoal = () => {
    const g = parseInt(customGoal, 10);
    if (!g || g < 1) { Alert.alert('Hata', 'Gecerli bir sayi girin.'); return; }
    handleSetGoal(g);
    setCustomGoal('');
  };

  const handlePhraseSelect = (i: number) => {
    setPhraseIndex(i);
    setCount(0);
    Haptics.selectionAsync();
  };

  // CircularProgress inline component using theme colors
  const size = 220;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = goal > 0 ? Math.min(count / goal, 1) : 0;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <View style={{ flex: 1, backgroundColor: C.background, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <TouchableOpacity
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm }}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={{ flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: C.text }}>Zikirmatik</Text>
        <TouchableOpacity
          style={[
            { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
            hapticEnabled && { backgroundColor: C.green50 },
          ]}
          onPress={() => setHapticEnabled((v) => !v)}
        >
          <Ionicons name={hapticEnabled ? 'phone-portrait' : 'phone-portrait-outline'} size={18} color={hapticEnabled ? C.primary : C.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Zikir Phrase Selector */}
      <View style={{ paddingVertical: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
          {ZIKIR_PHRASES.map((p, i) => (
            <TouchableOpacity
              key={i}
              style={[
                { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
                i === phraseIndex && { backgroundColor: C.primary, borderColor: C.primary },
              ]}
              onPress={() => handlePhraseSelect(i)}
            >
              <Text style={[
                { fontSize: 13, color: C.textLight, fontWeight: '500' },
                i === phraseIndex && { color: '#fff', fontWeight: '700' },
              ]}>
                {p.turkish}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Main Counter */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }}>
        <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Svg width={size} height={size}>
            {/* Background circle */}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={C.green100}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {/* Progress circle */}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={C.primary}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              rotation="-90"
              origin={`${size / 2}, ${size / 2}`}
            />
          </Svg>
          <View style={{ position: 'absolute', alignItems: 'center' }}>
            <Text style={{ fontSize: 56, fontWeight: '800', color: C.primary, lineHeight: 68 }}>{count}</Text>
            <Text style={{ fontSize: 16, color: C.textMuted, fontWeight: '600' }}>/ {goal}</Text>
            {sessions > 0 && (
              <View style={{ backgroundColor: C.gold, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, marginTop: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>{sessions}x</Text>
              </View>
            )}
          </View>
        </View>

        <Text style={{ fontSize: 32, color: C.text, fontWeight: '600', marginBottom: 8 }}>{phrase.arabic}</Text>
        <Text style={{ fontSize: 18, color: C.primary, fontWeight: '700', marginBottom: 6 }}>{phrase.turkish}</Text>
        <Text style={{ fontSize: 13, color: C.textMuted, textAlign: 'center', maxWidth: 260, lineHeight: 20 }}>{phrase.virtue}</Text>
      </View>

      {/* Tap Button */}
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={{
            marginHorizontal: 24,
            backgroundColor: C.primary,
            borderRadius: 24,
            paddingVertical: 22,
            alignItems: 'center' as const,
            ...Shadow.lg,
            marginBottom: 16,
          }}
          onPress={handleTap}
          onPressIn={handleTapPressIn}
          onPressOut={handleTapPressOut}
          activeOpacity={0.8}
        >
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>Dokunun</Text>
          <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>{goal - count} kaldi</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Action Row */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, marginBottom: 16, paddingHorizontal: 24 }}>
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12, ...Shadow.sm, borderWidth: 1, borderColor: C.border }}
          onPress={handleReset}
        >
          <Ionicons name="refresh-outline" size={20} color={C.error} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.error }}>Sifirla</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12, ...Shadow.sm, borderWidth: 1, borderColor: C.border }}
          onPress={() => setShowGoalModal(true)}
        >
          <Ionicons name="flag-outline" size={20} color={C.primary} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.primary }}>Hedef: {goal}</Text>
        </TouchableOpacity>
      </View>

      {/* Goal Modal */}
      <Modal visible={showGoalModal} animationType="fade" transparent onRequestClose={() => setShowGoalModal(false)}>
        <View style={{ flex: 1, backgroundColor: C.overlay, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 24, width: '85%', gap: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: C.text, textAlign: 'center' }}>Hedef Belirle</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              {PRESET_GOALS.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[
                    { flex: 1, backgroundColor: C.background, borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 2, borderColor: C.border },
                    goal === g && { borderColor: C.primary, backgroundColor: C.green50 },
                  ]}
                  onPress={() => handleSetGoal(g)}
                >
                  <Text style={[
                    { fontSize: 16, fontWeight: '700', color: C.text },
                    goal === g && { color: C.primary },
                  ]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                style={{ flex: 1, backgroundColor: C.background, borderRadius: 12, padding: 14, fontSize: 15, color: C.text, borderWidth: 1, borderColor: C.border }}
                placeholder="Ozel hedef..."
                value={customGoal}
                onChangeText={setCustomGoal}
                keyboardType="number-pad"
                placeholderTextColor={C.textMuted}
              />
              <TouchableOpacity
                style={{ backgroundColor: C.primary, borderRadius: 12, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' }}
                onPress={handleCustomGoal}
              >
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Belirle</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={{ alignItems: 'center', paddingVertical: 8 }} onPress={() => setShowGoalModal(false)}>
              <Text style={{ fontSize: 14, color: C.textMuted, fontWeight: '500' }}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
