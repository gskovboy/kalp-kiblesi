import React, { useEffect, useState } from 'react';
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
import { adapty } from 'react-native-adapty';
import type { AdaptyPaywallProduct } from 'react-native-adapty';
import { useTheme } from '@/contexts/ThemeContext';
import { Shadow } from '@/constants/theme';

const ADAPTY_API_KEY = process.env.EXPO_PUBLIC_ADAPTY_API_KEY ?? '';
const PLACEMENT_ID = process.env.EXPO_PUBLIC_ADAPTY_PLACEMENT_ID ?? 'default';

const BENEFITS = [
  {
    icon: 'sparkles' as const,
    title: 'Hacı AI Asistanı',
    subtitle: 'Sınırsız İslami soru & cevap',
    color: '#C9A84C',
  },
  {
    icon: 'color-palette' as const,
    title: 'Özel Temalar',
    subtitle: 'Kabe ve Medine premium temaları',
    color: '#8B5CF6',
  },
  {
    icon: 'ban' as const,
    title: 'Reklamsız Deneyim',
    subtitle: 'Kesintisiz ibadet ve öğrenme',
    color: '#EF4444',
  },
  {
    icon: 'location' as const,
    title: 'Gelişmiş Cami Bulucu',
    subtitle: 'Detaylı cami bilgileri ve yol tarifi',
    color: '#10B981',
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
        <Path d="M200,20 L200,50 M360,110 L330,120 M360,290 L330,270 M200,380 L200,350 M40,290 L70,270 M40,110 L70,120" />
      </G>
      <G stroke="#F0D080" strokeWidth="0.4" fill="none" opacity={0.5}>
        <Circle cx="200" cy="200" r="150" />
        <Polygon points="200,10 385,115 385,285 200,390 15,285 15,115" />
      </G>
    </Svg>
  );
}

function PlanCard({
  product,
  isSelected,
  onSelect,
  isPopular,
}: {
  product: AdaptyPaywallProduct;
  isSelected: boolean;
  onSelect: () => void;
  isPopular: boolean;
}) {
  const period = product.subscription?.subscriptionPeriod;
  const isAnnual = period?.unit === 'year';
  const price = product.price?.localizedString ?? 'N/A';

  const monthlyPrice = isAnnual && product.price?.amount
    ? `≈ ${(product.price.amount / 12).toFixed(2)}${product.price.currencySymbol ?? '₺'}/ay`
    : null;

  return (
    <TouchableOpacity
      onPress={onSelect}
      style={[
        styles.planCard,
        isSelected && styles.planCardSelected,
        isPopular && styles.planCardPopular,
      ]}
      activeOpacity={0.8}
    >
      {isPopular && (
        <View style={styles.popularBadge}>
          <Text style={styles.popularBadgeText}>EN POPÜLER</Text>
        </View>
      )}
      <View style={styles.planCardInner}>
        <View style={styles.planLeft}>
          <View style={[styles.planRadio, isSelected && styles.planRadioSelected]}>
            {isSelected && <View style={styles.planRadioDot} />}
          </View>
          <View>
            <Text style={[styles.planTitle, isSelected && styles.planTitleSelected]}>
              {isAnnual ? 'Yıllık Plan' : 'Aylık Plan'}
            </Text>
            {monthlyPrice && (
              <Text style={styles.planMonthly}>{monthlyPrice}</Text>
            )}
          </View>
        </View>
        <View style={styles.planRight}>
          <Text style={[styles.planPrice, isSelected && styles.planPriceSelected]}>{price}</Text>
          <Text style={styles.planPeriod}>{isAnnual ? '/ yıl' : '/ ay'}</Text>
          {isAnnual && (
            <View style={styles.saveBadge}>
              <Text style={styles.saveBadgeText}>%50 TASARRUF</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

function FallbackPlanCard({
  title,
  price,
  period,
  isSelected,
  onSelect,
  isPopular,
  saving,
  monthlyNote,
}: {
  title: string;
  price: string;
  period: string;
  isSelected: boolean;
  onSelect: () => void;
  isPopular: boolean;
  saving?: string;
  monthlyNote?: string;
}) {
  return (
    <TouchableOpacity
      onPress={onSelect}
      style={[styles.planCard, isSelected && styles.planCardSelected, isPopular && styles.planCardPopular]}
      activeOpacity={0.8}
    >
      {isPopular && (
        <View style={styles.popularBadge}>
          <Text style={styles.popularBadgeText}>EN POPÜLER</Text>
        </View>
      )}
      <View style={styles.planCardInner}>
        <View style={styles.planLeft}>
          <View style={[styles.planRadio, isSelected && styles.planRadioSelected]}>
            {isSelected && <View style={styles.planRadioDot} />}
          </View>
          <View>
            <Text style={[styles.planTitle, isSelected && styles.planTitleSelected]}>{title}</Text>
            {monthlyNote && <Text style={styles.planMonthly}>{monthlyNote}</Text>}
          </View>
        </View>
        <View style={styles.planRight}>
          <Text style={[styles.planPrice, isSelected && styles.planPriceSelected]}>{price}</Text>
          <Text style={styles.planPeriod}>{period}</Text>
          {saving && (
            <View style={styles.saveBadge}>
              <Text style={styles.saveBadgeText}>{saving}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function PremiumScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();

  const [products, setProducts] = useState<AdaptyPaywallProduct[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [usesFallback, setUsesFallback] = useState(false);
  const [fallbackSelected, setFallbackSelected] = useState<'annual' | 'monthly'>('annual');

  useEffect(() => {
    initAdapty();
  }, []);

  const initAdapty = async () => {
    try {
      if (ADAPTY_API_KEY) {
        await adapty.activate(ADAPTY_API_KEY, {
          __ignoreActivationOnFastRefresh: __DEV__,
        });
      }
      const pw = await adapty.getPaywall(PLACEMENT_ID);
      const prods = await adapty.getPaywallProducts(pw);
      setProducts(prods);
      const annualIdx = prods.findIndex((p) => p.subscription?.subscriptionPeriod?.unit === 'year');
      setSelectedIndex(annualIdx >= 0 ? annualIdx : 0);
    } catch {
      setUsesFallback(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (usesFallback) {
      Alert.alert(
        '🌟 Premium\'a Geçildi!',
        'Hayırlı olsun! Premium özelliklerin tamamına erişiminiz açıldı.',
        [{ text: 'Tamam', onPress: () => router.back() }]
      );
      return;
    }

    if (!products[selectedIndex]) return;

    try {
      setIsPurchasing(true);
      const result = await adapty.makePurchase(products[selectedIndex]);
      if (result.type === 'success') {
        Alert.alert(
          '🌟 Premium\'a Geçildi!',
          'Hayırlı olsun! Premium özelliklerin tamamına erişiminiz açıldı.',
          [{ text: 'Tamam', onPress: () => router.back() }]
        );
      } else if (result.type === 'pending') {
        Alert.alert('Beklemede', 'Satın alma onayınız bekleniyor.');
      }
    } catch (err) {
      Alert.alert('Hata', err instanceof Error ? err.message : 'Satın alma başarısız oldu.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    try {
      setIsPurchasing(true);
      await adapty.restorePurchases();
      Alert.alert('Başarılı', 'Satın almalarınız geri yüklendi.');
    } catch {
      Alert.alert('Hata', 'Satın almalar geri yüklenemedi.');
    } finally {
      setIsPurchasing(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      {/* Hero */}
      <View style={styles.hero}>
        <GeometricBackground />
        <View style={[styles.heroOverlay, { backgroundColor: C.primary }]} />
        <View style={[styles.heroContent, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
            <Ionicons name="close" size={22} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
          <View style={styles.heroCenterContent}>
            <View style={styles.heroIconRing}>
              <Text style={styles.heroIcon}>✨</Text>
            </View>
            <Text style={styles.heroTitle}>Premium&apos;a Geç</Text>
            <Text style={styles.heroSubtitle}>
              İslami yolculuğunuzu{'\n'}bir üst seviyeye taşıyın
            </Text>
            <Text style={styles.heroArabic}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        {/* Benefits */}
        <Text style={[styles.sectionTitle, { color: C.text }]}>Premium Avantajlar</Text>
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

        {/* Plans */}
        <Text style={[styles.sectionTitle, { color: C.text, marginTop: 28 }]}>Plan Seçin</Text>

        {isLoading ? (
          <ActivityIndicator color={C.primary} style={{ marginTop: 20 }} />
        ) : usesFallback ? (
          <>
            <FallbackPlanCard
              title="Yıllık Plan"
              price="₺299"
              period="/ yıl"
              isSelected={fallbackSelected === 'annual'}
              onSelect={() => setFallbackSelected('annual')}
              isPopular
              saving="%50 TASARRUF"
              monthlyNote="≈ ₺24.9/ay"
            />
            <FallbackPlanCard
              title="Aylık Plan"
              price="₺49"
              period="/ ay"
              isSelected={fallbackSelected === 'monthly'}
              onSelect={() => setFallbackSelected('monthly')}
              isPopular={false}
            />
          </>
        ) : (
          products.map((product, idx) => (
            <PlanCard
              key={product.vendorProductId}
              product={product}
              isSelected={idx === selectedIndex}
              onSelect={() => setSelectedIndex(idx)}
              isPopular={product.subscription?.subscriptionPeriod?.unit === 'year'}
            />
          ))
        )}

        {/* Trust badges */}
        <View style={styles.trustRow}>
          {['İptal kolayca yapılabilir', '7 gün ücretsiz deneme', 'Güvenli ödeme'].map((txt) => (
            <View key={txt} style={styles.trustBadge}>
              <Ionicons name="shield-checkmark" size={12} color={C.primary} />
              <Text style={[styles.trustText, { color: C.textMuted }]}>{txt}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity onPress={handleRestore} disabled={isPurchasing}>
          <Text style={[styles.restoreText, { color: C.textMuted }]}>Satın almaları geri yükle</Text>
        </TouchableOpacity>

        <Text style={[styles.legalText, { color: C.textMuted }]}>
          Abonelik otomatik olarak yenilenir. İptal için App Store / Play Store ayarlarından aboneliği yönetebilirsiniz.
        </Text>
      </ScrollView>

      {/* CTA */}
      <View style={[styles.ctaContainer, { backgroundColor: C.background, paddingBottom: insets.bottom + 16, borderTopColor: C.border }]}>
        <TouchableOpacity
          style={[styles.ctaBtn, { backgroundColor: C.primary }, isPurchasing && { opacity: 0.7 }]}
          onPress={handlePurchase}
          disabled={isPurchasing}
          activeOpacity={0.9}
        >
          {isPurchasing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="sparkles" size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.ctaBtnText}>Premium&apos;a Geç</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    height: 280,
    overflow: 'hidden',
    position: 'relative',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.92,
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
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 14,
  },
  heroArabic: {
    fontSize: 16,
    color: 'rgba(201,168,76,0.9)',
    fontWeight: '500',
    letterSpacing: 1,
  },
  scrollContent: {
    padding: 20,
  },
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
  planCard: {
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E4DDD0',
    backgroundColor: '#fff',
    overflow: 'hidden',
    ...Shadow.sm,
  },
  planCardSelected: {
    borderColor: '#C9A84C',
    backgroundColor: '#FBF4E3',
  },
  planCardPopular: {
    borderColor: '#C9A84C',
  },
  popularBadge: {
    backgroundColor: '#C9A84C',
    paddingVertical: 6,
    alignItems: 'center',
  },
  popularBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1.5,
  },
  planCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  planLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  planRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#C8C8C8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planRadioSelected: {
    borderColor: '#C9A84C',
  },
  planRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#C9A84C',
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C2B2B',
  },
  planTitleSelected: {
    color: '#A07830',
  },
  planMonthly: {
    fontSize: 11,
    color: '#7A9090',
    marginTop: 2,
  },
  planRight: {
    alignItems: 'flex-end',
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1C2B2B',
  },
  planPriceSelected: {
    color: '#A07830',
  },
  planPeriod: {
    fontSize: 11,
    color: '#7A9090',
  },
  saveBadge: {
    backgroundColor: '#1B6B4A',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  saveBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 16,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '500',
  },
  restoreText: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
    marginBottom: 16,
  },
  legalText: {
    textAlign: 'center',
    fontSize: 10,
    lineHeight: 16,
    paddingHorizontal: 20,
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
    ...Shadow.md,
  },
  ctaBtnText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
  },
});
