import mobileAds from 'react-native-google-mobile-ads';

let initialized = false;

export async function initializeAds(): Promise<void> {
  if (initialized) return;
  initialized = true;
  try {
    await mobileAds().initialize();
  } catch {
    // Allow lazy initialization on individual ad requests if startup init fails
    initialized = false;
  }
}
