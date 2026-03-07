import React, { useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';
import { Shadow } from '@/constants/theme';

interface PrayerTimeWidgetProps {
  nextPrayerName: string | null;
  nextPrayerTime: string | null;
  countdown: string | null;
}

export default function PrayerTimeWidget({
  nextPrayerName,
  nextPrayerTime,
  countdown,
}: PrayerTimeWidgetProps) {
  const { C, isDark } = useTheme();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.6,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.3,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();
    glow.start();

    return () => {
      pulse.stop();
      glow.stop();
    };
  }, [pulseAnim, glowAnim]);

  const getPrayerIcon = (name: string | null): string => {
    switch (name) {
      case 'Sabah': return 'sunny-outline';
      case '\u00D6\u011Fle': return 'sunny';
      case '\u0130kindi': return 'partly-sunny-outline';
      case 'Ak\u015Fam': return 'cloudy-night-outline';
      case 'Yats\u0131': return 'moon-outline';
      default: return 'time-outline';
    }
  };

  // Mini progress ring
  const ringSize = 52;
  const strokeWidth = 4;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Parse countdown to get a rough progress
  const parseCountdownProgress = useCallback(() => {
    if (!countdown) return 0;
    const parts = countdown.split(' ');
    let totalMinutes = 0;
    for (let i = 0; i < parts.length; i++) {
      const num = parseInt(parts[i]);
      if (!isNaN(num)) {
        if (parts[i + 1]?.startsWith('saat')) totalMinutes += num * 60;
        else if (parts[i + 1]?.startsWith('dakika')) totalMinutes += num;
      }
    }
    // Assuming max ~6 hours between prayers
    const maxMinutes = 360;
    return Math.max(0, Math.min(1, 1 - totalMinutes / maxMinutes));
  }, [countdown]);

  const progress = parseCountdownProgress();
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <View style={[styles.container, { backgroundColor: C.card, borderColor: C.border }, Shadow.sm]}>
      {/* Subtle glow accent */}
      <Animated.View
        style={[
          styles.glowAccent,
          {
            backgroundColor: C.primary,
            opacity: glowAnim,
          },
        ]}
      />

      <View style={styles.content}>
        {/* Left: Prayer info */}
        <View style={styles.leftSection}>
          <View style={styles.labelRow}>
            <View style={[styles.liveIndicator, { backgroundColor: C.success }]} />
            <Text style={[styles.label, { color: C.textMuted }]}>Sonraki Namaz</Text>
          </View>
          <Text style={[styles.prayerName, { color: C.text }]}>
            {nextPrayerName ?? '...'}
          </Text>
          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={13} color={C.primary} />
            <Text style={[styles.prayerTime, { color: C.primary }]}>
              {nextPrayerTime ?? '--:--'}
            </Text>
          </View>
        </View>

        {/* Right: Countdown ring */}
        <Animated.View style={[styles.rightSection, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.ringWrapper}>
            <Svg width={ringSize} height={ringSize}>
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={C.gold}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                origin={`${ringSize / 2}, ${ringSize / 2}`}
              />
            </Svg>
            <View style={styles.ringIcon}>
              <Ionicons
                name={getPrayerIcon(nextPrayerName) as keyof typeof Ionicons.glyphMap}
                size={20}
                color={C.gold}
              />
            </View>
          </View>
          <Text style={[styles.countdown, { color: C.textLight }]} numberOfLines={1}>
            {countdown ?? '...'}
          </Text>
        </Animated.View>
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
  glowAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    paddingTop: 16,
  },
  leftSection: {
    flex: 1,
    gap: 4,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  prayerName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  prayerTime: {
    fontSize: 14,
    fontWeight: '700',
  },
  rightSection: {
    alignItems: 'center',
    gap: 6,
  },
  ringWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringIcon: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdown: {
    fontSize: 11,
    fontWeight: '600',
    maxWidth: 100,
    textAlign: 'center',
  },
});
