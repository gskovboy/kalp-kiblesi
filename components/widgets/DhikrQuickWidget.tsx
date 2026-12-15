import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';
import { Shadow } from '@/constants/theme';
import { incrementZikirTotal, getZikirTotal } from '@/lib/spiritualStats';
import { sendQuickDhikrNotification } from '@/lib/notifications';

const QUICK_GOAL = 33;

const DHIKR_PHRASES = [
  { arabic: '\u0633\u0628\u062d\u0627\u0646 \u0627\u0644\u0644\u0647', turkish: 'Subhanallah' },
  { arabic: '\u0627\u0644\u062d\u0645\u062f \u0644\u0644\u0647', turkish: 'Elhamd\u00FClillah' },
  { arabic: '\u0627\u0644\u0644\u0647 \u0623\u0643\u0628\u0631', turkish: 'Allahu Ekber' },
];

export default function DhikrQuickWidget() {
  const { C } = useTheme();
  const [count, setCount] = useState(0);
  const [totalZikir, setTotalZikir] = useState(0);
  const [currentPhrase, setCurrentPhrase] = useState(0);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const completionAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getZikirTotal().then(setTotalZikir);
  }, []);

  useFocusEffect(
    useCallback(() => {
      getZikirTotal().then(setTotalZikir);
    }, [])
  );

  const ringSize = 44;
  const strokeWidth = 3.5;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = count / QUICK_GOAL;
  const strokeDashoffset = circumference * (1 - progress);

  const handleTap = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Button press animation
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.92, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 300, friction: 10, useNativeDriver: true }),
    ]).start();

    const newTotal = await incrementZikirTotal(1);
    setTotalZikir(newTotal);

    setCount((prev) => {
      const next = prev + 1;
      if (next >= QUICK_GOAL) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        // Celebration flash
        Animated.sequence([
          Animated.timing(completionAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(completionAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
        ]).start();
        // Move to next phrase
        setCurrentPhrase((p) => (p + 1) % DHIKR_PHRASES.length);
        return 0;
      }
      return next;
    });
  }, [scaleAnim, completionAnim]);

  const handleNotificationDhikr = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await sendQuickDhikrNotification();
  }, []);

  const phrase = DHIKR_PHRASES[currentPhrase];

  return (
    <View style={[styles.container, { backgroundColor: C.card, borderColor: C.border }, Shadow.sm]}>
      {/* Completion flash overlay */}
      <Animated.View
        style={[
          styles.completionFlash,
          {
            backgroundColor: C.gold,
            opacity: completionAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.15],
            }),
          },
        ]}
      />

      <View style={styles.content}>
        {/* Left: Phrase info + tap area */}
        <Animated.View style={[styles.tapArea, { transform: [{ scale: scaleAnim }] }]}>
          <TouchableOpacity
            style={[styles.tapButton, { backgroundColor: C.primary }]}
            onPress={handleTap}
            activeOpacity={0.8}
          >
            <View style={styles.tapInner}>
              <Svg width={ringSize} height={ringSize}>
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={C.goldLight}
                  strokeWidth={strokeWidth}
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  rotation="-90"
                  origin={`${ringSize / 2}, ${ringSize / 2}`}
                />
              </Svg>
              <View style={styles.tapCount}>
                <Text style={styles.tapCountText}>{count}</Text>
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Middle: Phrase info */}
        <View style={styles.phraseInfo}>
          <Text style={[styles.widgetLabel, { color: C.textMuted }]}>
            {'📿 Hızlı Zikir'}
          </Text>
          <Text style={[styles.arabicText, { color: C.text }]}>{phrase.arabic}</Text>
          <Text style={[styles.turkishText, { color: C.primary }]}>{phrase.turkish}</Text>
          <Text style={[styles.progressText, { color: C.textMuted }]}>
            {`${count}/${QUICK_GOAL} • Toplam: ${totalZikir.toLocaleString('tr-TR')}`}
          </Text>
        </View>

        {/* Right: Notification button */}
        <TouchableOpacity
          style={[styles.notifBtn, { backgroundColor: C.primaryBg }]}
          onPress={handleNotificationDhikr}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={18} color={C.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  completionFlash: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  tapArea: {},
  tapButton: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  tapInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapCount: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapCountText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  phraseInfo: {
    flex: 1,
    gap: 2,
  },
  widgetLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  arabicText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'left',
  },
  turkishText: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressText: {
    fontSize: 11,
    fontWeight: '500',
  },
  notifBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
