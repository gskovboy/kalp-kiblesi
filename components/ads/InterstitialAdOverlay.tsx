import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSupporter } from '@/contexts/SupporterContext';

const { width: SW } = Dimensions.get('window');
const SKIP_DELAY = 5; // seconds until skip button appears

interface InterstitialAdOverlayProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * InterstitialAdOverlay — a full-screen interstitial ad shown between screen transitions
 * for free users. Auto-skipable after SKIP_DELAY seconds.
 * In production, replace the mock content with a real AdMob InterstitialAd.
 */
export function InterstitialAdOverlay({ visible, onClose }: InterstitialAdOverlayProps) {
  const { isSupporter } = useSupporter();
  const router = useRouter();
  const [countdown, setCountdown] = useState(SKIP_DELAY);
  const [canSkip, setCanSkip] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (visible && !isSupporter) {
      setCountdown(SKIP_DELAY);
      setCanSkip(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      intervalRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            setCanSkip(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current!);
    }

    return () => {
      clearInterval(intervalRef.current!);
    };
  }, [visible, isSupporter, fadeAnim]);

  const handleClose = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onClose());
  }, [fadeAnim, onClose]);

  const handleRemoveAds = useCallback(() => {
    handleClose();
    router.push('/premium');
  }, [handleClose, router]);

  if (!visible || isSupporter) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={canSkip ? handleClose : undefined}
    >
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        {/* Ad Container */}
        <View style={styles.adContainer}>
          {/* Header */}
          <View style={styles.adHeader}>
            <View style={styles.adLabelWrap}>
              <Text style={styles.adLabelText}>Reklam</Text>
            </View>
            {canSkip ? (
              <TouchableOpacity style={styles.skipBtn} onPress={handleClose}>
                <Ionicons name="close" size={16} color="#fff" />
                <Text style={styles.skipBtnText}>Geç</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.countdownBadge}>
                <Text style={styles.countdownText}>{countdown}</Text>
              </View>
            )}
          </View>

          {/* Ad Creative — Islamic app promotion */}
          <View style={styles.adCreative}>
            <View style={styles.adBrandRow}>
              <View style={styles.adBrandIcon}>
                <Text style={styles.adBrandEmoji}>🕌</Text>
              </View>
              <View>
                <Text style={styles.adBrandName}>NurYolu</Text>
                <Text style={styles.adBrandTagline}>İslami Yolculuğunuz</Text>
              </View>
            </View>
            <View style={styles.adImagePlaceholder}>
              <Text style={styles.adImageArabic}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
              <Text style={styles.adImageTagline}>
                Her günü dua ile{'\n'}başlatın, tefekkürle bitirin.
              </Text>
            </View>
            <Text style={styles.adBodyText}>
              Hacı AI ile İslami sorularınıza cevap bulun, namaz vakitlerinizi takip edin,
              zikir çekin ve daha fazlası.
            </Text>
          </View>

          {/* Footer */}
          <View style={styles.adFooter}>
            <TouchableOpacity style={styles.removeAdsBtn} onPress={handleRemoveAds}>
              <Ionicons name="ban" size={14} color="#C9A84C" />
              <Text style={styles.removeAdsBtnText}>Reklamları Kaldır</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

// ── Hook ─────────────────────────────────────────────────────────────────────

const INTERSTITIAL_INTERVAL = 4; // show every N non-sensitive transitions

let sessionTransitionCount = 0;
let interstitialCallbacks: (() => void)[] = [];

/**
 * Call triggerInterstitialCheck() on screen focus from any non-sensitive screen.
 * Register/unregister a listener to know when to show the overlay.
 */
export function triggerInterstitialCheck() {
  sessionTransitionCount += 1;
  if (sessionTransitionCount % INTERSTITIAL_INTERVAL === 0) {
    interstitialCallbacks.forEach((cb) => cb());
  }
}

export function useInterstitialAd() {
  const { isSupporter } = useSupporter();
  const [showAd, setShowAd] = useState(false);

  useEffect(() => {
    if (isSupporter) return;

    const cb = () => setShowAd(true);
    interstitialCallbacks.push(cb);
    return () => {
      interstitialCallbacks = interstitialCallbacks.filter((fn) => fn !== cb);
    };
  }, [isSupporter]);

  const closeAd = useCallback(() => setShowAd(false), []);

  return { showAd, closeAd };
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  adContainer: {
    width: SW - 40,
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
  },
  adHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#1B6B4A',
  },
  adLabelWrap: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  adLabelText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  skipBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  countdownBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
  adCreative: {
    padding: 20,
    gap: 14,
  },
  adBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  adBrandIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#E8F5EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adBrandEmoji: { fontSize: 26 },
  adBrandName: { fontSize: 18, fontWeight: '800', color: '#1C2B2B' },
  adBrandTagline: { fontSize: 12, color: '#7A9090', marginTop: 1 },
  adImagePlaceholder: {
    backgroundColor: '#1B6B4A',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  adImageArabic: {
    fontSize: 18,
    color: '#C9A84C',
    fontWeight: '600',
    letterSpacing: 1,
  },
  adImageTagline: {
    fontSize: 15,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '600',
  },
  adBodyText: {
    fontSize: 13,
    color: '#4A6060',
    lineHeight: 20,
    textAlign: 'center',
  },
  adFooter: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    padding: 14,
    alignItems: 'center',
  },
  removeAdsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  removeAdsBtnText: {
    fontSize: 12,
    color: '#C9A84C',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
