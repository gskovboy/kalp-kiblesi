import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

const CHUNK_SIZE = 1800;
const CHUNK_PREFIX = '__chunked__:';

function sanitizeSecureKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function clearSecureChunks(safeKey: string, count: number): Promise<void> {
  const deletions: Promise<void>[] = [];
  for (let i = 0; i < count; i += 1) {
    deletions.push(SecureStore.deleteItemAsync(`${safeKey}_chunk_${i}`).catch(() => {}));
  }
  await Promise.all(deletions);
}

/**
 * Chunked SecureStore adapter backed by Android Keystore / iOS Keychain.
 * Splits values exceeding SecureStore's ~2 KB per-item limit and migrates
 * any legacy plaintext AsyncStorage session entries automatically.
 */
const ChunkedSecureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(key);
    }

    const safeKey = sanitizeSecureKey(key);
    try {
      const meta = await SecureStore.getItemAsync(safeKey);
      if (meta !== null) {
        if (meta.startsWith(CHUNK_PREFIX)) {
          const count = Number.parseInt(meta.slice(CHUNK_PREFIX.length), 10);
          if (!Number.isFinite(count) || count <= 0) return null;
          const chunks = await Promise.all(
            Array.from({ length: count }, (_, i) =>
              SecureStore.getItemAsync(`${safeKey}_chunk_${i}`)
            )
          );
          if (chunks.some((c) => c === null)) return null;
          return chunks.join('');
        }
        return meta;
      }

      // One-time migration from legacy unencrypted AsyncStorage
      const legacy = await AsyncStorage.getItem(key);
      if (legacy !== null) {
        await this.setItem(key, legacy);
        await AsyncStorage.removeItem(key).catch(() => {});
        return legacy;
      }
      return null;
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(key, value);
      return;
    }

    const safeKey = sanitizeSecureKey(key);
    const existingMeta = await SecureStore.getItemAsync(safeKey).catch(() => null);
    if (existingMeta?.startsWith(CHUNK_PREFIX)) {
      const oldCount = Number.parseInt(existingMeta.slice(CHUNK_PREFIX.length), 10);
      if (Number.isFinite(oldCount) && oldCount > 0) {
        await clearSecureChunks(safeKey, oldCount);
      }
    }

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(safeKey, value);
    } else {
      const chunks: string[] = [];
      for (let i = 0; i < value.length; i += CHUNK_SIZE) {
        chunks.push(value.slice(i, i + CHUNK_SIZE));
      }
      await Promise.all(
        chunks.map((chunk, i) =>
          SecureStore.setItemAsync(`${safeKey}_chunk_${i}`, chunk)
        )
      );
      await SecureStore.setItemAsync(safeKey, `${CHUNK_PREFIX}${chunks.length}`);
    }

    // Remove any legacy plaintext copy
    await AsyncStorage.removeItem(key).catch(() => {});
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(key);
      return;
    }

    const safeKey = sanitizeSecureKey(key);
    try {
      const meta = await SecureStore.getItemAsync(safeKey);
      if (meta?.startsWith(CHUNK_PREFIX)) {
        const count = Number.parseInt(meta.slice(CHUNK_PREFIX.length), 10);
        if (Number.isFinite(count) && count > 0) {
          await clearSecureChunks(safeKey, count);
        }
      }
      await SecureStore.deleteItemAsync(safeKey);
    } catch {
      // Ignore cleanup errors
    }
    await AsyncStorage.removeItem(key).catch(() => {});
  },
};

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      storage: ChunkedSecureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

// Handle app state changes for token refresh
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
