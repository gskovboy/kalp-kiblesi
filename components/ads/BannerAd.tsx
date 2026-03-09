import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSupporter } from '@/contexts/SupporterContext';

interface BannerAdProps {
  style?: object;
}

/**
 * BannerAd — shown at the bottom of non-sensitive screens for free users.
 * Supporters see nothing (returns null).
 * In production, replace the inner content with a real AdMob BannerAd component.
 */
export default function BannerAd({ style }: BannerAdProps) {
  const { isSupporter } = useSupporter();
  const router = useRouter();

  if (isSupporter) return null;

  return (
    <TouchableOpacity
      style={[styles.container, style]}
      activeOpacity={0.85}
      onPress={() => router.push('/premium')}
    >
      <View style={styles.adLabelWrap}>
        <Text style={styles.adLabelText}>R</Text>
      </View>
      <View style={styles.iconWrap}>
        <Text style={styles.iconEmoji}>🌙</Text>
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.adTitle} numberOfLines={1}>
          NurYolu Destekçisi Olun
        </Text>
        <Text style={styles.adSubtitle} numberOfLines={1}>
          Reklamları kaldırın · Sınırsız Hacı AI
        </Text>
      </View>
      <View style={styles.ctaWrap}>
        <Text style={styles.ctaText}>Keşfet</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 56,
    backgroundColor: '#F0F4FF',
    borderTopWidth: 1,
    borderTopColor: '#D8E0F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 8,
  },
  adLabelWrap: {
    width: 16,
    height: 16,
    borderRadius: 3,
    backgroundColor: '#B0BBD0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adLabelText: {
    fontSize: 9,
    color: '#fff',
    fontWeight: '800',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E8EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 20,
  },
  textWrap: {
    flex: 1,
  },
  adTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A2744',
  },
  adSubtitle: {
    fontSize: 10,
    color: '#6B80A8',
    marginTop: 1,
  },
  ctaWrap: {
    backgroundColor: '#2176AE',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  ctaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
});
