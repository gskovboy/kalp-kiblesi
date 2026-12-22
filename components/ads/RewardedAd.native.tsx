import { useEffect, useState, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import {
  RewardedAd,
  RewardedAdEventType,
  AdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';
import { useSupporter } from '@/contexts/SupporterContext';

const PROD_REWARDED_UNIT_ID = (
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_IOS_REWARDED_AD_UNIT_ID
    : process.env.EXPO_PUBLIC_REWARDED_AD_UNIT_ID
) ?? '';
const adUnitId = __DEV__ ? TestIds.REWARDED : PROD_REWARDED_UNIT_ID.trim();

/**
 * Hook to manage Rewarded Ad state and logic.
 */
export function useRewardedAd() {
  const { isSupporter } = useSupporter();
  const [loaded, setLoaded] = useState(false);
  const [isShowing, setIsShowing] = useState(false);
  const rewardedRef = useRef<RewardedAd | null>(null);
  const rewardCallbackRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (isSupporter || !adUnitId) return;

    const ad = RewardedAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });
    rewardedRef.current = ad;

    const unsubscribeLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setLoaded(true);
    });

    const unsubscribeEarned = ad.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      () => {
        const callback = rewardCallbackRef.current;
        rewardCallbackRef.current = null;
        callback?.();
      }
    );

    const unsubscribeClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      rewardCallbackRef.current = null;
      setLoaded(false);
      setIsShowing(false);
      ad.load();
    });

    const unsubscribeError = ad.addAdEventListener(AdEventType.ERROR, () => {
      setLoaded(false);
      setIsShowing(false);
    });

    ad.load();

    return () => {
      unsubscribeLoaded();
      unsubscribeEarned();
      unsubscribeClosed();
      unsubscribeError();
      rewardedRef.current = null;
      rewardCallbackRef.current = null;
    };
  }, [isSupporter]);

  const showRewardedAd = useCallback(
    async (onRewardEarned: () => void) => {
      const ad = rewardedRef.current;
      if (isSupporter || !loaded || !ad) {
        return false;
      }

      rewardCallbackRef.current = onRewardEarned;

      try {
        setIsShowing(true);
        await ad.show();
        return true;
      } catch (error) {
        console.error('Failed to show rewarded ad:', error);
        rewardCallbackRef.current = null;
        setIsShowing(false);
        return false;
      }
    },
    [loaded, isSupporter]
  );

  return {
    isLoaded: loaded,
    showRewardedAd,
    isShowing,
  };
}
