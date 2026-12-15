import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G, Polygon, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';
import { useSupporter } from '@/contexts/SupporterContext';
import { Shadow } from '@/constants/theme';

const BENEFITS = [
  {
    icon: 'ban' as const,
    title: 'Reklamsız Deneyim',
    subtitle: 'Tüm reklamlar kalıcı olarak kaldırılır',
    color: '#1B6B4A',
  },
  {
    icon: 'sparkles' as const,
    title: 'Sınırsız Kalp Kıblesi AI',
    subtitle: 'İslami soru & cevap sınırı olmadan',
    color: '#C9A84C',
  },
  {
    icon: 'location' as const,
    title: 'Gelişmiş Cami Bulucu',
    subtitle: 'Detaylı cami bilgileri ve yol tarifi',
    color: '#3A7BD5',
  },
  {
    icon: 'heart' as const,
    title: 'Uygulamayı Destekleyin',
    subtitle: 'Geliştirmeye katkı sağlayın',
    color: '#D94F4F',
  },
];

function GeometricBackground() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 400 400"
      style={StyleSheet.absoluteFillObject}
      opacity={0.12}
    >
      <Defs>
        <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#C9A84C" stopOpacity="1" />
          <Stop offset="1" stopColor="#F0D080" stopOpacity="0.3" />
        </LinearGradient>
      </Defs>
      <G stroke="#C9A84C" strokeWidth="0.8" fill="none">
        <Polygon points="200,20 360,110 360,290 200,380 40,290 40,110" />
        <Polygon points="200,50 330,120 330,270 200,350 70,270 70,120" />
        <Polygon points="200,80 300,140 300,260 200,320 100,260 100,140" />
        <Circle cx="200" cy="200" r="120" />
        <Circle cx="200" cy="200" r="90" />
        <Circle cx="200" cy="200" r="60" />
        <Circle cx="200" cy="200" r="30" />
        <Path d="M200,80 L200,320 M80,200 L320,200 M115,115 L285,285 M285,115 L115,285" />
      </G>
      <G stroke="#F0D080" strokeWidth="0.4" fill="none" opacity={0.5}>
        <Circle cx="200" cy="200" r="150" />
        <Polygon points="200,10 385,115 385,285 200,390 15,285 15,115" />
      </G>
    </Svg>
  );
}

export default function PremiumScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const {
    isSupporter,
    isSupporterLoading,
    lifetimePriceString,
    purchaseLifetime,
    restorePurchases,
  } = useSupporter();

  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const handlePurchase = async () => {
    try {
      setIsPurchasing(true);
      const success = await purchaseLifetime();
      if (success) {
        Alert.alert(
          '🌿 Kalp Kıblesi Destekçisi Oldunuz!',
          'Hayırlı olsun! Tüm reklamlar kaldırıldı ve sınırsız özelliklere erişiminiz açıldı. Allah kabul etsin! 🤲',
          [{ text: 'Âmîn', onPress: () => router.back() }]
        );
      }
    } catch (err) {
      Alert.alert('Hata', err instanceof Error ? err.message : 'Satın alma başarısız oldu.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    try {
      setIsRestoring(true);
      const restored = await restorePurchases();
      if (restored) {
        Alert.alert('Başarılı', 'Satın almalarınız geri yüklendi.');
      } else {
        Alert.alert('Bilgi', 'Bu hesapta aktif bir destekçi satın alması bulunamadı.');
      }
    } catch (err) {
      Alert.alert('Hata', err instanceof Error ? err.message : 'Satın almalar geri yüklenemedi.');
    } finally {
      setIsRestoring(false);
    }
  };

  // ── Supporter Thank-You Screen ──────────────────────────────────────────
  if (isSupporter) {
    return (
      <View style={[styles.container, { backgroundColor: C.background }]}>
        <View style={styles.hero}>
          <GeometricBackground />
          <View style={[styles.heroOverlay, { backgroundColor: '#1B6B4A' }]} />
          <View style={[styles.heroContent, { paddingTop: insets.top + 12 }]}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
              <Ionicons name="close" size={22} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>
            <View style={styles.heroCenterContent}>
              <View style={[styles.heroIconRing, { borderColor: 'rgba(201,168,76,0.6)' }]}>
                <Text style={styles.heroIcon}>🌿</Text>
              </View>
              <Text style={styles.heroTitle}>Kalp Kıblesi Destekçisi</Text>
              <Text style={styles.heroSubtitle}>
                Desteğiniz için teşekkürler{'\n'}Allah razı olsun 🤲
              </Text>
              <Text style={styles.heroArabic}>جَزَاكَ اللهُ خَيْرًا</Text>
            </View>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        >
          <View style={[styles.thankYouCard, { backgroundColor: C.card, borderColor: '#C9A84C' }]}>
            <Text style={styles.thankYouFloral}>❁</Text>
            <Text style={[styles.thankYouTitle, { color: C.goldDark }]}>
              Cömertliğiniz için teşekkürler
            </Text>
            <Text style={[styles.thankYouText, { color: C.textMuted }]}>
              Desteğiniz sayesinde Kalp Kıblesi gelişmeye ve tüm kullanıcılara daha iyi hizmet
              sunmaya devam edecek. Hayırlı ve bereketli bir yolculuk dileriz.
            </Text>
            <Text style={[styles.thankYouQuote, { color: C.gold }]}>
              بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
            </Text>
          </View>

          <Text style={[styles.sectionTitle, { color: C.text }]}>Aktif Ayrıcalıklarınız</Text>
          {BENEFITS.map((benefit) => (
            <View key={benefit.title} style={[styles.benefitRow, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={[styles.benefitIcon, { backgroundColor: benefit.color + '20' }]}>
                <Ionicons name={benefit.icon} size={22} color={benefit.color} />
              </View>
              <View style={styles.benefitText}>
                <Text style={[styles.benefitTitle, { color: C.text }]}>{benefit.title}</Text>
                <Text style={[styles.benefitSub, { color: C.textMuted }]}>{benefit.subtitle}</Text>
              </View>
              <Ionicons name="checkmark-circle" size={22} color={C.success} />
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  // ── Purchase Screen ─────────────────────────────────────────────────────
  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={styles.hero}>
        <GeometricBackground />
        <View style={[styles.heroOverlay, { backgroundColor: '#1B6B4A' }]} />
        <View style={[styles.heroContent, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
            <Ionicons name="close" size={22} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
          <View style={styles.heroCenterContent}>
            <View style={styles.heroIconRing}>
              <Text style={styles.heroIcon}>✨</Text>
            </View>
            <Text style={styles.heroTitle}>Destekçi Olun</Text>
            <Text style={styles.heroSubtitle}>
              Tek seferlik ödeme ile{'\n'}ömür boyu reklamsız deneyim
            </Text>
            <Text style={styles.heroArabic}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 130 }]}
      >
        <Text style={[styles.sectionTitle, { color: C.text }]}>Destekçi Ayrıcalıkları</Text>
        {BENEFITS.map((benefit) => (
          <View key={benefit.title} style={[styles.benefitRow, { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={[styles.benefitIcon, { backgroundColor: benefit.color + '20' }]}>
              <Ionicons name={benefit.icon} size={22} color={benefit.color} />
            </View>
            <View style={styles.benefitText}>
              <Text style={[styles.benefitTitle, { color: C.text }]}>{benefit.title}</Text>
              <Text style={[styles.benefitSub, { color: C.textMuted }]}>{benefit.subtitle}</Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color={C.success} />
          </View>
        ))}

        {/* Price Card */}
        <View style={[styles.priceCard, { backgroundColor: C.card, borderColor: '#C9A84C' }]}>
          <View style={styles.priceCardInner}>
            <View style={styles.lifetimeBadge}>
              <Text style={styles.lifetimeBadgeText}>KALİCİ · TEK ÖDEME</Text>
            </View>
            <Text style={[styles.priceCardTitle, { color: C.text }]}>Ömür Boyu Erişim</Text>
            <View style={styles.priceRow}>
              {isSupporterLoading ? (
                <ActivityIndicator color="#C9A84C" />
              ) : (
                <>
                  <Text style={styles.priceAmount}>{lifetimePriceString}</Text>
                  <Text style={[styles.pricePeriod, { color: C.textMuted }]}> · bir kez</Text>
                </>
              )}
            </View>
            <Text style={[styles.priceNote, { color: C.textMuted }]}>
              Abonelik yok • Tekrar ödeme yok • Ömür boyu geçerli
            </Text>
          </View>
        </View>

        <View style={styles.trustRow}>
          {['Güvenli ödeme', 'Tekrarsız ödeme', 'Ömür boyu erişim'].map((txt) => (
            <View key={txt} style={styles.trustBadge}>
              <Ionicons name="shield-checkmark" size={13} color={C.primary} />
              <Text style={[styles.trustText, { color: C.textMuted }]}>{txt}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity onPress={handleRestore} disabled={isRestoring || isPurchasing}>
          {isRestoring ? (
            <ActivityIndicator color={C.textMuted} style={{ marginBottom: 16 }} />
          ) : (
            <Text style={[styles.restoreText, { color: C.textMuted }]}>
              Daha önce satın aldıysanız geri yükleyin
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* CTA */}
      <View style={[styles.ctaContainer, { backgroundColor: C.background, paddingBottom: insets.bottom + 16, borderTopColor: C.border }]}>
        <TouchableOpacity
          style={[styles.ctaBtn, (isPurchasing || isSupporterLoading) && { opacity: 0.7 }]}
          onPress={handlePurchase}
          disabled={isPurchasing || isSupporterLoading}
          activeOpacity={0.9}
        >
          {isPurchasing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="heart" size={20} color="#C9A84C" style={{ marginRight: 8 }} />
              <Text style={styles.ctaBtnText}>
                Destekçi Ol — {isSupporterLoading ? '...' : lifetimePriceString}
              </Text>
            </>
          )}
        </TouchableOpacity>
        <Text style={[styles.legalText, { color: C.textMuted }]}>
          Tek seferlik ödeme. Otomatik yenileme yoktur. App Store / Play Store üzerinden işlem gerçekleştirilir.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    height: 270,
    overflow: 'hidden',
    position: 'relative',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.94,
  },
  heroContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  heroCenterContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -10,
  },
  heroIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(201,168,76,0.25)',
    borderWidth: 2,
    borderColor: 'rgba(201,168,76,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heroIcon: { fontSize: 32 },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 12,
  },
  heroArabic: {
    fontSize: 15,
    color: 'rgba(201,168,76,0.9)',
    fontWeight: '500',
    letterSpacing: 1,
  },
  scrollContent: { padding: 20 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
    letterSpacing: 0.2,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    ...Shadow.sm,
  },
  benefitIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { flex: 1 },
  benefitTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  benefitSub: { fontSize: 12, lineHeight: 18 },
  priceCard: {
    borderRadius: 20,
    marginTop: 24,
    marginBottom: 14,
    borderWidth: 2,
    overflow: 'hidden',
    ...Shadow.md,
  },
  priceCardInner: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  lifetimeBadge: {
    backgroundColor: '#C9A84C',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 4,
  },
  lifetimeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1.5,
  },
  priceCardTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: '#1B6B4A',
  },
  pricePeriod: {
    fontSize: 14,
    fontWeight: '500',
  },
  priceNote: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 18,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: { fontSize: 11, fontWeight: '500' },
  restoreText: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
    marginBottom: 10,
  },
  ctaContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  ctaBtn: {
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    backgroundColor: '#1B6B4A',
    borderWidth: 2,
    borderColor: '#C9A84C',
    ...Shadow.md,
  },
  ctaBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
  },
  legalText: {
    textAlign: 'center',
    fontSize: 10,
    lineHeight: 15,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  thankYouCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
    borderWidth: 2,
    ...Shadow.md,
  },
  thankYouFloral: { fontSize: 36 },
  thankYouTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  thankYouText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  thankYouQuote: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 1,
    marginTop: 4,
  },
});
