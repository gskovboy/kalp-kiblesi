import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';

function AppStack() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="auth/callback" />
        <Stack.Screen name="tools/zikirmatik" />
        <Stack.Screen name="tools/kaza-tracker" />
        <Stack.Screen name="tools/qibla" />
        <Stack.Screen name="tools/imsakiye" />
        <Stack.Screen name="tools/ayet-discovery" />
        <Stack.Screen name="tools/cuma-mesajlari" />
        <Stack.Screen name="tools/en-yakin-cami" />
        <Stack.Screen name="haci-ai" />
        <Stack.Screen name="wallpapers" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="premium" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppStack />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
