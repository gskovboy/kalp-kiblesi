import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { supabase, isSupabaseConfigured } from './supabase';

export interface AuthUserSummary {
  id: string;
  email: string | null;
}

const LOCAL_KEY_PREFIXES = [
  '@nuryolu_',
  '@islamimate_',
  '@kalpkiblesi_',
  '@quran_',
  'v1_trans_',
];

export async function getCurrentAuthUser(): Promise<AuthUserSummary | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return { id: user.id, email: user.email ?? null };
  } catch {
    return null;
  }
}

export async function signOutAccount(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Çıkış yapılamadı.');
  }
}

export async function clearAllLocalUserData(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore notification cancellation errors
  }

  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const keysToRemove = allKeys.filter(
      (key) =>
        LOCAL_KEY_PREFIXES.some((prefix) => key.startsWith(prefix)) ||
        key.startsWith('sb-')
    );
    if (keysToRemove.length > 0) {
      await AsyncStorage.multiRemove(keysToRemove);
    }
  } catch {
    // Ignore storage clear errors
  }
}

export async function deleteAccountAndData(): Promise<{
  mode: 'account_and_local' | 'local_only';
}> {
  const user = await getCurrentAuthUser();

  if (user && isSupabaseConfigured) {
    let deletedOnServer = false;

    try {
      const { data, error } = await supabase.functions.invoke('delete-account');
      if (!error && data?.deleted) {
        deletedOnServer = true;
      }
    } catch {
      // Fallback to RPC below
    }

    if (!deletedOnServer) {
      try {
        const { error: rpcError } = await supabase.rpc('delete_own_account');
        if (!rpcError) {
          deletedOnServer = true;
        }
      } catch {
        // Handled below
      }
    }

    if (!deletedOnServer) {
      throw new Error(
        'Hesabınız sunucudan silinemedi. İnternet bağlantınızı kontrol edin veya destek@kalpkiblesi.com adresinden silme talebinde bulunun.'
      );
    }

    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignore signOut cleanup error after deletion
    }

    await clearAllLocalUserData();
    return { mode: 'account_and_local' };
  }

  await clearAllLocalUserData();
  return { mode: 'local_only' };
}
