import React from 'react';
import { Platform } from 'react-native';
import { BannerAd as GAMBannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useSupporter } from '@/contexts/SupporterContext';

interface BannerAdProps {
  unitId?: string;
}

const PROD_BANNER_UNIT_ID = (
  Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_IOS_BANNER_AD_UNIT_ID
    : process.env.EXPO_PUBLIC_BANNER_AD_UNIT_ID
) ?? '';
const DEFAULT_BANNER_UNIT_ID = __DEV__ ? TestIds.BANNER : PROD_BANNER_UNIT_ID.trim();

/**
 * Native implementation of BannerAd using react-native-google-mobile-ads.
 * Strict adherence to AI_RULES.md: Checks isSupporter and uses platform-specific file.
 */
export default function BannerAd({ unitId }: BannerAdProps) {
  const { isSupporter } = useSupporter();

  // If user is a supporter, do not render or initialize ads.
  if (isSupporter) return null;

  const adUnitId = (unitId || DEFAULT_BANNER_UNIT_ID).trim();
  // Never serve Google TestIds in production release builds when unit ID is missing
  if (!adUnitId) return null;

  return (
    <GAMBannerAd
      unitId={adUnitId}
      size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      requestOptions={{
        requestNonPersonalizedAdsOnly: true,
      }}
      onAdFailedToLoad={(error) => {
        if (__DEV__) console.warn('Banner Ad failed to load: ', error);
      }}
    />
  );
}
