module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'transform-inline-environment-variables',
        {
          include: [
            'EXPO_PUBLIC_GEMINI_API_KEY',
            'EXPO_PUBLIC_GEMINI_MODEL',
            'EXPO_PUBLIC_USE_AI_EDGE_FUNCTION',
            'EXPO_PUBLIC_SUPABASE_URL',
            'EXPO_PUBLIC_SUPABASE_ANON_KEY',
            'EXPO_PUBLIC_ADAPTY_API_KEY',
            'EXPO_PUBLIC_ADAPTY_PLACEMENT_ID',
            'EXPO_PUBLIC_BANNER_AD_UNIT_ID',
            'EXPO_PUBLIC_INTERSTITIAL_AD_UNIT_ID',
            'EXPO_PUBLIC_REWARDED_AD_UNIT_ID',
            'EXPO_PUBLIC_IOS_BANNER_AD_UNIT_ID',
            'EXPO_PUBLIC_IOS_INTERSTITIAL_AD_UNIT_ID',
            'EXPO_PUBLIC_IOS_REWARDED_AD_UNIT_ID',
          ],
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
