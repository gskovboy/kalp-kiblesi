import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { Shadow } from '@/constants/theme';
import { QURAN_VERSES, QuranVerse } from '@/constants/islamicData';

function getDailyAyah(): QuranVerse {
  const now = new Date();
  const dayIndex = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
  return QURAN_VERSES[dayIndex % QURAN_VERSES.length];
}

export default function DailyAyahWidget() {
  const { C, isDark } = useTheme();
  const verse = getDailyAyah();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const getCategoryInfo = (category: string): { label: string; icon: string; color: string } => {
    switch (category) {
      case 'sabir': return { label: 'Sab\u0131r', icon: '\u{1F33F}', color: C.primary };
      case 'sukur': return { label: '\u015E\u00FCk\u00FCr', icon: '\u{1F64F}', color: C.gold };
      case 'umut': return { label: 'Umut', icon: '\u2728', color: C.info };
      case 'rahmet': return { label: 'Rahmet', icon: '\u{1F49A}', color: C.success };
      default: return { label: 'Ayet', icon: '\u{1F4D6}', color: C.primary };
    }
  };

  const categoryInfo = getCategoryInfo(verse.category);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${verse.arabic}\n\n${verse.turkish}\n\n\u2014 ${verse.surah} Suresi, Ayet ${verse.ayah}\n\nIslamimate`,
      });
    } catch {
      // Silent fail
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? C.card : C.cream,
          borderColor: C.border,
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
        Shadow.sm,
      ]}
    >
      {/* Top decorative bar */}
      <View style={[styles.topBar, { backgroundColor: C.gold }]} />

      {/* Header row */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.badge, { backgroundColor: C.primaryBg }]}>
            <Text style={styles.badgeIcon}>{categoryInfo.icon}</Text>
            <Text style={[styles.badgeText, { color: categoryInfo.color }]}>
              G\u00FCn\u00FCn Ayeti
            </Text>
          </View>
          <Text style={[styles.surahRef, { color: C.textMuted }]}>
            {verse.surah} {verse.ayah}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.shareBtn, { backgroundColor: C.primaryBg }]}
          onPress={handleShare}
          activeOpacity={0.7}
        >
          <Ionicons name="share-outline" size={16} color={C.primary} />
        </TouchableOpacity>
      </View>

      {/* Arabic text */}
      <Text style={[styles.arabic, { color: C.gold }]} numberOfLines={2}>
        {verse.arabic}
      </Text>

      {/* Ornamental divider */}
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: C.divider }]} />
        <Text style={[styles.dividerDot, { color: C.gold }]}>{'\u2756'}</Text>
        <View style={[styles.dividerLine, { backgroundColor: C.divider }]} />
      </View>

      {/* Turkish translation */}
      <Text style={[styles.turkish, { color: C.text }]} numberOfLines={3}>
        {verse.turkish}
      </Text>

      {/* Category badge */}
      <View style={[styles.categoryTag, { backgroundColor: categoryInfo.color + '15' }]}>
        <Text style={[styles.categoryText, { color: categoryInfo.color }]}>
          {categoryInfo.label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 16,
    paddingTop: 18,
    position: 'relative',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
    gap: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  badgeIcon: {
    fontSize: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  surahRef: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 4,
  },
  shareBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabic: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'right',
    lineHeight: 32,
    marginBottom: 8,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
    gap: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerDot: {
    fontSize: 10,
  },
  turkish: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 22,
    marginBottom: 10,
  },
  categoryTag: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
