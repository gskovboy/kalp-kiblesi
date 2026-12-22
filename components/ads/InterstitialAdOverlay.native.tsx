import { useEffect, useState, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import { useSupporter } from '@/contexts/SupporterContext';

const PROD_INTERSTITIAL_UNIT_ID = (
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_IOS_INTERSTITIAL_AD_UNIT_ID
    : process.env.EXPO_PUBLIC_INTERSTITIAL_AD_UNIT_ID
) ?? '';
const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : PROD_INTERSTITIAL_UNIT_ID.trim();

const interstitial = adUnitId
  ? InterstitialAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    })
  : null;

export const MAX_DAILY_INTERSTITIAL_ADS = 5;
const DAILY_INTERSTITIAL_KEY = '@nuryolu_daily_interstitial_count';
const INTERSTITIAL_INTERVAL = 4;

interface DailyInterstitialRecord {
  date: string;
  count: number;
}

let cachedDailyRecord: DailyInterstitialRecord | null = null;
let isShowingAd = false;
let countedCurrentPresentation = false;
let sessionTransitionCount = 0;
let interstitialCallbacks: (() => void)[] = [];

function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function getDailyInterstitialRecord(): Promise<DailyInterstitialRecord> {
  const today = getLocalDateKey();
  if (cachedDailyRecord && cachedDailyRecord.date === today) {
    return cachedDailyRecord;
  }

  try {
    const raw = await AsyncStorage.getItem(DAILY_INTERSTITIAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyInterstitialRecord>;
      if (parsed.date === today && typeof parsed.count === 'number' && parsed.count >= 0) {
        cachedDailyRecord = { date: today, count: parsed.count };
        return cachedDailyRecord;
      }
    }
  } catch {
    // Fallback to fresh daily record below
  }

  cachedDailyRecord = { date: today, count: 0 };
  return cachedDailyRecord;
}

async function canShowDailyInterstitial(): Promise<boolean> {
  const record = await getDailyInterstitialRecord();
  return record.count < MAX_DAILY_INTERSTITIAL_ADS;
}

async function markCurrentPresentationCounted(): Promise<void> {
  if (countedCurrentPresentation) return;
  countedCurrentPresentation = true;

  const current = await getDailyInterstitialRecord();
  const next: DailyInterstitialRecord = {
    date: getLocalDateKey(),
    count: current.count + 1,
  };
  cachedDailyRecord = next;
  try {
    await AsyncStorage.setItem(DAILY_INTERSTITIAL_KEY, JSON.stringify(next));
  } catch {
    // Keep in-memory cap enforced even if AsyncStorage fails
  }
}

/**
 * Native implementation of InterstitialAd using react-native-google-mobile-ads.
 * Enforces a persistent daily cap of MAX_DAILY_INTERSTITIAL_ADS (5/day).
 */
export function InterstitialAdOverlay({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { isSupporter } = useSupporter();
  const [loaded, setLoaded] = useState(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isSupporter || !interstitial) return;

    const adInstance = interstitial;
    let mounted = true;

    const unsubscribeLoaded = adInstance.addAdEventListener(AdEventType.LOADED, () => {
      if (mounted) setLoaded(true);
    });

    const unsubscribeOpened = adInstance.addAdEventListener(AdEventType.OPENED, () => {
      markCurrentPresentationCounted();
    });

    const unsubscribeClosed = adInstance.addAdEventListener(AdEventType.CLOSED, () => {
      isShowingAd = false;
      countedCurrentPresentation = false;
      if (mounted) setLoaded(false);
      onCloseRef.current();

      canShowDailyInterstitial().then((allowed) => {
        if (allowed && mounted) {
          adInstance.load();
        }
      });
    });

    const unsubscribeError = adInstance.addAdEventListener(AdEventType.ERROR, () => {
      isShowingAd = false;
      countedCurrentPresentation = false;
      if (mounted) setLoaded(false);
    });

    canShowDailyInterstitial().then((allowed) => {
      if (allowed && mounted) {
        adInstance.load();
      }
    });

    return () => {
      mounted = false;
      unsubscribeLoaded();
      unsubscribeOpened();
      unsubscribeClosed();
      unsubscribeError();
    };
  }, [isSupporter]);

  useEffect(() => {
    if (!visible) return;

    if (!loaded || isSupporter || isShowingAd || !interstitial) {
      onCloseRef.current();
      return;
    }

    const adInstance = interstitial;
    let cancelled = false;
    (async () => {
      const allowed = await canShowDailyInterstitial();
      if (cancelled) return;
      if (!allowed || isShowingAd) {
        onCloseRef.current();
        return;
      }

      isShowingAd = true;
      countedCurrentPresentation = false;
      try {
        await adInstance.show();
        await markCurrentPresentationCounted();
      } catch {
        isShowingAd = false;
        countedCurrentPresentation = false;
        setLoaded(false);
        onCloseRef.current();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, loaded, isSupporter]);

  return null;
}

export function triggerInterstitialCheck() {
  sessionTransitionCount += 1;
  if (sessionTransitionCount % INTERSTITIAL_INTERVAL !== 0) {
    return;
  }
  if (isShowingAd) return;

  canShowDailyInterstitial().then((allowed) => {
    if (!allowed || isShowingAd) return;
    const activeCb = interstitialCallbacks[interstitialCallbacks.length - 1];
    activeCb?.();
  });
}

export function useInterstitialAd() {
  const { isSupporter } = useSupporter();
  const isFocused = useIsFocused();
  const [showAd, setShowAd] = useState(false);

  useEffect(() => {
    if (isSupporter || !isFocused) return;
    const cb = () => setShowAd(true);
    interstitialCallbacks.push(cb);
    return () => {
      interstitialCallbacks = interstitialCallbacks.filter((fn) => fn !== cb);
    };
  }, [isSupporter, isFocused]);

  const closeAd = useCallback(() => setShowAd(false), []);

  return { showAd, closeAd };
}
