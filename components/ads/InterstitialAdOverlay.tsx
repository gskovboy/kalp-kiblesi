/**
 * Web/Stub implementation of InterstitialAdOverlay.
 */
export const MAX_DAILY_INTERSTITIAL_ADS = 5;

export function InterstitialAdOverlay({ visible: _visible, onClose: _onClose }: { visible: boolean; onClose: () => void }) {
  return null;
}

export function triggerInterstitialCheck() {
  // No-op on web
}

export function useInterstitialAd() {
  return { showAd: false, closeAd: () => {} };
}
