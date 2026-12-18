import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { SupporterProvider } from '@/contexts/SupporterContext';
import {
  initializeNotifications,
  setupDhikrNotificationResponseHandler,
  syncNotificationsWithSavedSettings,
} from '@/lib/notifications';
import { initializeAds } from '@/components/ads/initializeAds';

function AppStack() {
  const { isDark } = useTheme();
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    // Initialize notification system (categories, channels) and AdMob SDK
    initializeNotifications();
    initializeAds();

    // Set up interactive notification response handler for dhikr actions
    const subscription = setupDhikrNotificationResponseHandler();

    // Re-sync 7-day prayer notifications when app returns to foreground
    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (prevState.match(/inactive|background/) && nextState === 'active') {
        syncNotificationsWithSavedSettings({ requestPermission: false });
      }
    });

    return () => {
      subscription.remove();
      appStateSubscription.remove();
    };
  }, []);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 250,
      }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="auth/callback" options={{ animation: 'fade' }} />
        <Stack.Screen name="tools/zikirmatik" />
        <Stack.Screen name="tools/kaza-tracker" />
        <Stack.Screen name="tools/qibla" />
        <Stack.Screen name="tools/imsakiye" />
        <Stack.Screen name="tools/ayet-discovery" />
        <Stack.Screen name="tools/surah/[id]" />
        <Stack.Screen name="tools/cuma-mesajlari" />
        <Stack.Screen name="tools/en-yakin-cami" />
        <Stack.Screen name="haci-ai" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="settings" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="privacy-policy" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="premium" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <SupporterProvider>
            <AppStack />
          </SupporterProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
