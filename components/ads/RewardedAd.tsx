/**
 * Web/Stub implementation of RewardedAd logic.
 * Returns defaults that won't trigger ad logic on unsupported platforms.
 */
export function useRewardedAd() {
  return {
    isLoaded: false,
    showRewardedAd: async (_onRewardEarned: () => void) => {
      // On web/unsupported, we just immediately grant reward for testing/bypass
      // Or simply do nothing. For strictness, we'll do nothing.
      return false;
    },
    isShowing: false,
  };
}
