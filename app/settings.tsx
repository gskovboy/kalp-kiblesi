import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useSupporter } from '@/contexts/SupporterContext';
import {
  hasNotificationPermission,
  scheduleDhikrReminder,
  cancelDhikrReminders,
  isDhikrReminderEnabled,
  requestNotificationPermissions,
  scheduleAzanNotifications,
  cancelAzanNotifications,
  scheduleFridayReminder,
  cancelFridayReminder,
  scheduleDailyVerseNotifications,
  cancelDailyVerseNotifications,
  syncNotificationsWithSavedSettings,
  getScheduledAzanCount,
  sendTestAzanNotification,
} from '@/lib/notifications';
import {
  getCurrentAuthUser,
  signOutAccount,
  deleteAccountAndData,
  AuthUserSummary,
} from '@/lib/account';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getBlockedAuthors, unblockAuthor, BlockedAuthor } from '@/lib/duaFeed';
import BannerAd from '@/components/ads/BannerAd';

const SETTINGS_KEY = '@nuryolu_settings';
// Migration: also check old key
const SETTINGS_KEY_OLD = '@islamimate_settings';

interface Settings {
  city: string;
  autoLocation: boolean;
  azanNotification: boolean;
  fridayReminder: boolean;
  dailyVerseNotification: boolean;
  dhikrReminder: boolean;
  showPrayerWidget: boolean;
  showNameWidget: boolean;
  showDuaWidget: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  city: 'İstanbul',
  autoLocation: false,
  azanNotification: true,
  fridayReminder: true,
  dailyVerseNotification: true,
  dhikrReminder: false,
  showPrayerWidget: true,
  showNameWidget: true,
  showDuaWidget: true,
};

const CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Kayseri', 'Trabzon'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C, isDark, setTheme, resetTheme } = useTheme();
  const { isSupporter, isSupporterLoading, purchaseLifetime, restorePurchases } = useSupporter();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [cityInput, setCityInput] = useState('');
  const [editingCity, setEditingCity] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [notificationPermGranted, setNotificationPermGranted] = useState(true);
  const [scheduledAzanCount, setScheduledAzanCount] = useState<number | null>(null);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [blockedAuthors, setBlockedAuthors] = useState<BlockedAuthor[]>([]);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const refreshNotificationStatus = useCallback(async () => {
    const granted = await hasNotificationPermission();
    setNotificationPermGranted(granted);
    if (granted) {
      await syncNotificationsWithSavedSettings({ requestPermission: false });
      const count = await getScheduledAzanCount();
      setScheduledAzanCount(count);
    } else {
      setScheduledAzanCount(0);
    }
  }, []);

  const refreshAccountAndModeration = useCallback(() => {
    getCurrentAuthUser().then(setAuthUser);
    getBlockedAuthors().then(setBlockedAuthors);
  }, []);

  useEffect(() => {
    loadSettings();
    isDhikrReminderEnabled().then((enabled) => {
      setSettings((prev) => ({ ...prev, dhikrReminder: enabled }));
    });
    refreshNotificationStatus();
    refreshAccountAndModeration();
  }, [refreshAccountAndModeration, refreshNotificationStatus]);

  useFocusEffect(
    useCallback(() => {
      refreshNotificationStatus();
      refreshAccountAndModeration();
    }, [refreshAccountAndModeration, refreshNotificationStatus])
  );

  const loadSettings = async () => {
    // Try new key first, then migrate from old key
    let val = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!val) {
      val = await AsyncStorage.getItem(SETTINGS_KEY_OLD);
    }
    if (val) {
      try {
        const saved = JSON.parse(val);
        setSettings({ ...DEFAULT_SETTINGS, ...saved });
        setCityInput(saved.city || DEFAULT_SETTINGS.city);
      } catch {}
    } else {
      setCityInput(DEFAULT_SETTINGS.city);
    }
  };

  const updateSetting = async <K extends keyof Settings>(key: K, value: Settings[K]) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
  };

  const openSystemNotificationSettings = () => {
    Linking.openSettings().catch(() => {
      Alert.alert('Bilgi', 'Lütfen cihaz Ayarlar > Uygulamalar > Kalp Kıblesi bölümünden bildirimlere izin verin.');
    });
  };

  const handleGrantNotificationPermission = async () => {
    const granted = await requestNotificationPermissions();
    setNotificationPermGranted(granted);
    if (!granted) {
      Alert.alert(
        'Bildirim İzni Gerekli',
        'Ezan bildirimlerinin gelmesi için cihaz ayarlarından Bildirimler ve Alarmlar/Hatırlatıcılar izinlerini açın.',
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Ayarları Aç', onPress: openSystemNotificationSettings },
        ]
      );
      return;
    }
    await syncNotificationsWithSavedSettings({ requestPermission: false });
    const count = await getScheduledAzanCount();
    setScheduledAzanCount(count);
    Alert.alert('Bildirimler Aktif', 'Seçili tüm bildirimleriniz zamanlandı.');
  };

  const handleTestAzanNotification = async () => {
    const ok = await sendTestAzanNotification();
    if (!ok) {
      setNotificationPermGranted(false);
      Alert.alert(
        'Bildirim İzni Gerekli',
        'Test bildirimi için cihaz ayarlarından bildirim izni verin.',
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Ayarları Aç', onPress: openSystemNotificationSettings },
        ]
      );
      return;
    }
    Alert.alert(
      'Test Bildirimi Gönderildi',
      '3 saniye içinde bir test ezan bildirimi gelecektir. Gelmiyorsa cihaz ayarlarından pil tasarrufunu ve bildirim/alarm izinlerini kontrol edin.'
    );
  };

  const handleAutoLocationChange = async (enabled: boolean) => {
    if (enabled) {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Konum İzni', 'Otomatik konum için konum izni gereklidir.');
        return;
      }
    }
    await updateSetting('autoLocation', enabled);
    if (settings.azanNotification && notificationPermGranted) {
      await scheduleAzanNotifications(false);
      setScheduledAzanCount(await getScheduledAzanCount());
    }
  };

  const applyCity = async (city: string) => {
    await updateSetting('city', city);
    if (settings.azanNotification && notificationPermGranted) {
      await scheduleAzanNotifications(false);
      setScheduledAzanCount(await getScheduledAzanCount());
    }
  };

  const saveCity = async () => {
    if (!cityInput.trim()) { Alert.alert('Hata', 'Şehir adı boş olamaz.'); return; }
    const trimmed = cityInput.trim();
    setEditingCity(false);
    await applyCity(trimmed);
  };

  const handleSupporterPurchase = async () => {
    try {
      setIsPurchasing(true);
      const success = await purchaseLifetime();
      if (success) {
        Alert.alert(
          '🌿 Kalp Kıblesi Destekçisi Oldunuz!',
          'Hayırlı olsun! Tüm reklamlar kaldırıldı. Allah kabul etsin! 🤲',
          [{ text: 'Âmîn' }]
        );
      }
    } catch (err) {
      Alert.alert('Hata', err instanceof Error ? err.message : 'Satın alma başarısız oldu.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    try {
      setIsPurchasing(true);
      const restored = await restorePurchases();
      if (restored) {
        Alert.alert('Başarılı', 'Satın almalarınız geri yüklendi.');
      } else {
        Alert.alert('Bilgi', 'Bu hesapta aktif bir destekçi satın alması bulunamadı.');
      }
    } catch (err) {
      Alert.alert('Hata', err instanceof Error ? err.message : 'Geri yükleme başarısız oldu.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Çıkış Yap', 'Hesabınızdan çıkış yapmak istiyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        onPress: async () => {
          try {
            await signOutAccount();
            setAuthUser(null);
            Alert.alert('Çıkış Yapıldı', 'Hesabınızdan çıkış yapıldı.');
          } catch (err) {
            Alert.alert('Hata', err instanceof Error ? err.message : 'Çıkış yapılamadı.');
          }
        },
      },
    ]);
  };

  const handleDeleteAccountOrData = () => {
    const isSignedIn = !!authUser;
    Alert.alert(
      isSignedIn ? 'Hesabımı Sil' : 'Yerel Verilerimi Sil',
      isSignedIn
        ? 'Hesabınız, profil bilgileriniz, zikir/kaza/namaz kayıtlarınız ve uygulama tercihleriniz kalıcı olarak silinecektir. Bu işlem geri alınamaz.'
        : 'Bu cihazdaki profil bilgileriniz, zikir/kaza/namaz kayıtlarınız ve bildirim ayarlarınız kalıcı olarak silinecektir. Devam etmek istiyor musunuz?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: isSignedIn ? 'Hesabımı Kalıcı Olarak Sil' : 'Verileri Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeletingAccount(true);
              const result = await deleteAccountAndData();
              await resetTheme();
              setAuthUser(null);
              setBlockedAuthors([]);
              setSettings(DEFAULT_SETTINGS);
              setCityInput(DEFAULT_SETTINGS.city);
              Alert.alert(
                'İşlem Tamamlandı',
                result.mode === 'account_and_local'
                  ? 'Hesabınız ve cihazınızdaki tüm verileriniz silindi.'
                  : 'Cihazınızdaki tüm uygulama verileriniz silindi.',
                [{ text: 'Tamam', onPress: () => router.replace('/(tabs)') }]
              );
            } catch (err) {
              Alert.alert(
                'Silme İşlemi Başarısız',
                err instanceof Error ? err.message : 'İşlem sırasında bir hata oluştu.'
              );
            } finally {
              setIsDeletingAccount(false);
            }
          },
        },
      ]
    );
  };

  const handleUnblockAuthor = async (author: BlockedAuthor) => {
    const next = await unblockAuthor(author.key);
    setBlockedAuthors(next);
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: C.text },
    scrollContent: { padding: 20, gap: 20 },
    section: { gap: 10 },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: C.text },
    sectionCard: { backgroundColor: C.card, borderRadius: 16, overflow: 'hidden', ...Shadow.sm, borderWidth: 1, borderColor: C.border },
    settingRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
    settingInfo: { flex: 1 },
    settingLabel: { fontSize: 15, fontWeight: '600', color: C.text },
    settingSubtitle: { fontSize: 12, color: C.textMuted, marginTop: 2 },
    divider: { height: 1, backgroundColor: C.divider, marginHorizontal: 14 },
    cityValue: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.green50, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
    cityValueText: { fontSize: 14, color: C.primary, fontWeight: '600' },
    cityEdit: { flexDirection: 'row', gap: 6 },
    cityInput: { flex: 1, backgroundColor: C.background, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14, color: C.text, borderWidth: 1, borderColor: C.border },
    saveBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
    citiesRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
    cityChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: C.background, borderWidth: 1, borderColor: C.border },
    cityChipActive: { backgroundColor: C.primary, borderColor: C.primary },
    cityChipText: { fontSize: 12, color: C.textLight, fontWeight: '500' },
    cityChipTextActive: { color: '#fff', fontWeight: '700' },
    appInfo: { alignItems: 'center', paddingVertical: 20, gap: 4 },
    appInfoTitle: { fontSize: 18, fontWeight: '700', color: C.primary },
    appInfoVersion: { fontSize: 13, color: C.textMuted },
    appInfoQuote: { fontSize: 18, color: C.gold, marginTop: 8 },
    themeSegmented: { flexDirection: 'row', gap: 10, padding: 12 },
    themeOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: C.border,
      backgroundColor: C.background,
    },
    themeOptionActive: {
      borderColor: C.primary,
      backgroundColor: C.primaryBg,
    },
    themeOptionText: { fontSize: 14, fontWeight: '600', color: C.textMuted },
    themeOptionTextActive: { color: C.primary, fontWeight: '700' },
  });

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Ayarlar</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 20 }]}
      >
        {/* 🎨 Theme Section (Açık / Koyu) */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>🎨 Görünüm</Text>
          <View style={s.sectionCard}>
            <View style={s.themeSegmented}>
              <TouchableOpacity
                style={[s.themeOption, !isDark && s.themeOptionActive]}
                onPress={() => setTheme('light')}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="sunny-outline"
                  size={18}
                  color={!isDark ? C.primary : C.textMuted}
                />
                <Text style={[s.themeOptionText, !isDark && s.themeOptionTextActive]}>
                  Açık Tema
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.themeOption, isDark && s.themeOptionActive]}
                onPress={() => setTheme('dark')}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="moon-outline"
                  size={18}
                  color={isDark ? C.primary : C.textMuted}
                />
                <Text style={[s.themeOptionText, isDark && s.themeOptionTextActive]}>
                  Koyu Tema
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Location Section */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>📍 Konum</Text>
          <View style={s.sectionCard}>
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Otomatik Konum</Text>
                <Text style={s.settingSubtitle}>GPS ile konum al</Text>
              </View>
              <Switch
                value={settings.autoLocation}
                onValueChange={handleAutoLocationChange}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={s.divider} />
            {!settings.autoLocation && (
              <View>
                <View style={s.settingRow}>
                  <View style={s.settingInfo}>
                    <Text style={s.settingLabel}>Şehir</Text>
                    <Text style={s.settingSubtitle}>Namaz vakitleri için şehir</Text>
                  </View>
                  {!editingCity ? (
                    <TouchableOpacity style={s.cityValue} onPress={() => setEditingCity(true)}>
                      <Text style={s.cityValueText}>{settings.city}</Text>
                      <Ionicons name="pencil-outline" size={14} color={C.primary} />
                    </TouchableOpacity>
                  ) : (
                    <View style={s.cityEdit}>
                      <TextInput
                        style={s.cityInput}
                        value={cityInput}
                        onChangeText={setCityInput}
                        autoFocus
                        placeholder="Şehir adı"
                        placeholderTextColor={C.textMuted}
                      />
                      <TouchableOpacity style={s.saveBtn} onPress={saveCity}>
                        <Ionicons name="checkmark" size={18} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
                <View style={s.divider} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.citiesRow}>
                  {CITIES.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[s.cityChip, settings.city === c && s.cityChipActive]}
                      onPress={() => { setCityInput(c); setEditingCity(false); applyCity(c); }}
                    >
                      <Text style={[s.cityChipText, settings.city === c && s.cityChipTextActive]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </View>

        {/* Notifications */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>🔔 Bildirimler</Text>
          {!notificationPermGranted &&
            (settings.azanNotification ||
              settings.fridayReminder ||
              settings.dailyVerseNotification ||
              settings.dhikrReminder) && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: C.green50,
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: C.primary,
                }}
              >
                <Ionicons name="notifications-off-outline" size={20} color={C.primary} />
                <Text style={{ flex: 1, fontSize: 12, color: C.text, lineHeight: 17 }}>
                  Bildirimlerin zamanında gelmesi için cihaz bildirimi izni gerekiyor.
                </Text>
                <TouchableOpacity
                  onPress={handleGrantNotificationPermission}
                  style={{
                    backgroundColor: C.primary,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>İzin Ver</Text>
                </TouchableOpacity>
              </View>
            )}
          <View style={s.sectionCard}>
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Ezan Bildirimi</Text>
                <Text style={s.settingSubtitle}>
                  {settings.azanNotification && notificationPermGranted && scheduledAzanCount !== null
                    ? `Her namaz vakti bildir (5 vakit · ${scheduledAzanCount} vakit zamanlandı)`
                    : 'Her namaz vakti bildir (5 vakit)'}
                </Text>
              </View>
              <Switch
                value={settings.azanNotification}
                onValueChange={async (v) => {
                  if (v) {
                    const hasPermission = await requestNotificationPermissions();
                    setNotificationPermGranted(hasPermission);
                    if (!hasPermission) {
                      Alert.alert(
                        'Bildirim İzni',
                        'Ezan bildirimleri için bildirim izni gereklidir.',
                        [
                          { text: 'Vazgeç', style: 'cancel' },
                          { text: 'Ayarları Aç', onPress: openSystemNotificationSettings },
                        ]
                      );
                      return;
                    }
                    await updateSetting('azanNotification', true);
                    await scheduleAzanNotifications(false);
                    setScheduledAzanCount(await getScheduledAzanCount());
                  } else {
                    await updateSetting('azanNotification', false);
                    await cancelAzanNotifications();
                    setScheduledAzanCount(0);
                  }
                }}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            {settings.azanNotification && (
              <>
                <View style={s.divider} />
                <View style={s.settingRow}>
                  <View style={s.settingInfo}>
                    <Text style={s.settingLabel}>Bildirim Testi & Sistem Ayarı</Text>
                    <Text style={s.settingSubtitle}>
                      Gecikme yaşarsanız cihazda Alarm & Pil iznini açın
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={handleTestAzanNotification}
                      style={{
                        backgroundColor: C.green50,
                        borderColor: C.primary,
                        borderWidth: 1,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ color: C.primary, fontSize: 12, fontWeight: '700' }}>Test Et</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={openSystemNotificationSettings}
                      style={{
                        backgroundColor: C.background,
                        borderColor: C.border,
                        borderWidth: 1,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ color: C.textLight, fontSize: 12, fontWeight: '600' }}>Ayarlar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
            <View style={s.divider} />
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Cuma Hatırlatıcısı</Text>
                <Text style={s.settingSubtitle}>Her Cuma saat 10:30’da hatırlat</Text>
              </View>
              <Switch
                value={settings.fridayReminder}
                onValueChange={async (v) => {
                  if (v) {
                    const hasPermission = await requestNotificationPermissions();
                    setNotificationPermGranted(hasPermission);
                    if (!hasPermission) {
                      Alert.alert('Bildirim İzni', 'Cuma hatırlatıcısı için bildirim izni gereklidir.');
                      return;
                    }
                    await updateSetting('fridayReminder', true);
                    await scheduleFridayReminder(false);
                  } else {
                    await updateSetting('fridayReminder', false);
                    await cancelFridayReminder();
                  }
                }}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={s.divider} />
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Günlük Ayet</Text>
                <Text style={s.settingSubtitle}>Her gün saat 08:30’da ayet bildirimi</Text>
              </View>
              <Switch
                value={settings.dailyVerseNotification}
                onValueChange={async (v) => {
                  if (v) {
                    const hasPermission = await requestNotificationPermissions();
                    setNotificationPermGranted(hasPermission);
                    if (!hasPermission) {
                      Alert.alert('Bildirim İzni', 'Günlük ayet bildirimi için bildirim izni gereklidir.');
                      return;
                    }
                    await updateSetting('dailyVerseNotification', true);
                    await scheduleDailyVerseNotifications(false);
                  } else {
                    await updateSetting('dailyVerseNotification', false);
                    await cancelDailyVerseNotifications();
                  }
                }}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={s.divider} />
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>📿 Zikir Hatırlatıcısı</Text>
                <Text style={s.settingSubtitle}>Sabah ve akşam zikir bildirimi</Text>
              </View>
              <Switch
                value={settings.dhikrReminder}
                onValueChange={async (v) => {
                  if (v) {
                    const hasPermission = await requestNotificationPermissions();
                    setNotificationPermGranted(hasPermission);
                    if (!hasPermission) {
                      Alert.alert('Bildirim İzni', 'Zikir hatırlatıcıları için bildirim izni gereklidir.');
                      return;
                    }
                    await scheduleDhikrReminder(false);
                  } else {
                    await cancelDhikrReminders();
                  }
                  await updateSetting('dhikrReminder', v);
                }}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
          </View>
        </View>

        {/* Widget Settings */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>🏠 Ana Sayfa Widgetları</Text>
          <View style={s.sectionCard}>
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Namaz Vakitleri</Text>
                <Text style={s.settingSubtitle}>Ana sayfada vakitler</Text>
              </View>
              <Switch
                value={settings.showPrayerWidget}
                onValueChange={(v) => updateSetting('showPrayerWidget', v)}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={s.divider} />
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Günün İsmi</Text>
                <Text style={s.settingSubtitle}>Esmaül Hüsna kartı</Text>
              </View>
              <Switch
                value={settings.showNameWidget}
                onValueChange={(v) => updateSetting('showNameWidget', v)}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={s.divider} />
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Günün Duası</Text>
                <Text style={s.settingSubtitle}>Günlük dua kartı</Text>
              </View>
              <Switch
                value={settings.showDuaWidget}
                onValueChange={(v) => updateSetting('showDuaWidget', v)}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
          </View>
        </View>

        {/* ── Supporter / Remove Ads Section ─────────────────────────────── */}
        {isSupporter ? (
          /* Kalp Kıblesi Destekçisi Badge */
          <View style={[styles.supporterBadge, { backgroundColor: C.card }]}>
            <View style={styles.supporterBadgeGlow} />
            <Text style={styles.supporterFloral}>❁</Text>
            <View style={styles.supporterBadgeContent}>
              <Text style={styles.supporterBadgeTitle}>Kalp Kıblesi Destekçisi</Text>
              <Text style={[styles.supporterBadgeSub, { color: C.textMuted }]}>
                Cömertliğiniz için teşekkürler — Allah razı olsun 🤲
              </Text>
            </View>
            <Ionicons name="checkmark-circle" size={24} color="#C9A84C" />
          </View>
        ) : (
          /* Remove Ads / Support Button */
          <TouchableOpacity
            style={[styles.removeAdsBanner, isPurchasing && { opacity: 0.7 }]}
            onPress={handleSupporterPurchase}
            disabled={isPurchasing || isSupporterLoading}
            activeOpacity={0.88}
          >
            <View style={styles.removeAdsGlow} />
            <View style={styles.removeAdsIconWrap}>
              {isPurchasing || isSupporterLoading ? (
                <ActivityIndicator color="#C9A84C" />
              ) : (
                <Ionicons name="heart" size={24} color="#C9A84C" />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.removeAdsBannerTitle}>
                Reklamları Kaldır – Uygulamayı Destekle
              </Text>
              <Text style={styles.removeAdsBannerSub}>
                Tek seferlik ödeme · Ömür boyu reklamsız
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#C9A84C" />
          </TouchableOpacity>
        )}

        {!isSupporter && (
          <TouchableOpacity onPress={handleRestore} style={{ alignSelf: 'center' }} disabled={isPurchasing}>
            <Text style={{ fontSize: 12, color: C.textMuted, textDecorationLine: 'underline' }}>
              Satın almaları geri yükle
            </Text>
          </TouchableOpacity>
        )}

        {/* Engellenen Kullanıcılar */}
        {blockedAuthors.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>🚫 Engellenen Kullanıcılar</Text>
            <View style={s.sectionCard}>
              {blockedAuthors.map((author, idx) => (
                <React.Fragment key={author.key}>
                  <View style={s.settingRow}>
                    <View style={s.settingInfo}>
                      <Text style={s.settingLabel}>{author.label}</Text>
                      <Text style={s.settingSubtitle}>Dua duvarı paylaşımları gizli</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleUnblockAuthor(author)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 10,
                        backgroundColor: C.green50,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: C.primary }}>
                        Engeli Kaldır
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {idx < blockedAuthors.length - 1 && <View style={s.divider} />}
                </React.Fragment>
              ))}
            </View>
          </View>
        )}

        {/* Hesap ve Veri Yönetimi */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>👤 Hesap ve Veriler</Text>
          <View style={s.sectionCard}>
            {authUser ? (
              <>
                <View style={s.settingRow}>
                  <View style={s.settingInfo}>
                    <Text style={s.settingLabel}>Aktif Hesap</Text>
                    <Text style={s.settingSubtitle}>{authUser.email || 'Kayıtlı kullanıcı'}</Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={20} color={C.primary} />
                </View>
                <View style={s.divider} />
                <TouchableOpacity style={s.settingRow} onPress={handleSignOut} activeOpacity={0.7}>
                  <View style={s.settingInfo}>
                    <Text style={s.settingLabel}>Çıkış Yap</Text>
                    <Text style={s.settingSubtitle}>Hesap oturumunu kapat</Text>
                  </View>
                  <Ionicons name="log-out-outline" size={20} color={C.textMuted} />
                </TouchableOpacity>
                <View style={s.divider} />
              </>
            ) : (
              isSupabaseConfigured && (
                <>
                  <TouchableOpacity
                    style={s.settingRow}
                    onPress={() => router.push('/(auth)/login')}
                    activeOpacity={0.7}
                  >
                    <View style={s.settingInfo}>
                      <Text style={s.settingLabel}>Giriş Yap / Hesap Oluştur</Text>
                      <Text style={s.settingSubtitle}>Dua Kardeşliği hesabını yönet</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
                  </TouchableOpacity>
                  <View style={s.divider} />
                </>
              )
            )}

            <TouchableOpacity
              style={s.settingRow}
              onPress={handleDeleteAccountOrData}
              disabled={isDeletingAccount}
              activeOpacity={0.7}
            >
              <View style={s.settingInfo}>
                <Text style={[s.settingLabel, { color: C.error }]}>
                  {authUser ? 'Hesabımı Sil' : 'Yerel Verilerimi Sil'}
                </Text>
                <Text style={s.settingSubtitle}>
                  {authUser
                    ? 'Hesabı ve tüm kayıtlı verileri kalıcı olarak sil'
                    : 'Cihazdaki profil, zikir, kaza ve ayarları temizle'}
                </Text>
              </View>
              {isDeletingAccount ? (
                <ActivityIndicator size="small" color={C.error} />
              ) : (
                <Ionicons name="trash-outline" size={20} color={C.error} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Yasal & Gizlilik */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>📄 Yasal &amp; Gizlilik</Text>
          <View style={s.sectionCard}>
            <TouchableOpacity
              style={s.settingRow}
              onPress={() => router.push('/privacy-policy')}
              activeOpacity={0.7}
            >
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Gizlilik Politikası</Text>
                <Text style={s.settingSubtitle}>Türkçe &amp; English · Verilerinizin korunması</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
            </TouchableOpacity>
            <View style={s.divider} />
            <TouchableOpacity
              style={s.settingRow}
              onPress={() => Linking.openURL('https://vestark.com/kalpkiblesi')}
              activeOpacity={0.7}
            >
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Web Sitesi</Text>
                <Text style={s.settingSubtitle}>vestark.com/kalpkiblesi</Text>
              </View>
              <Ionicons name="open-outline" size={18} color={C.textMuted} />
            </TouchableOpacity>
            <View style={s.divider} />
            <TouchableOpacity
              style={s.settingRow}
              onPress={() => Linking.openURL('mailto:info@vestark.com')}
              activeOpacity={0.7}
            >
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Destek &amp; İletişim</Text>
                <Text style={s.settingSubtitle}>info@vestark.com</Text>
              </View>
              <Ionicons name="mail-outline" size={18} color={C.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* App Info */}
        <View style={s.appInfo}>
          <Text style={s.appInfoTitle}>Kalp Kıblesi</Text>
          <Text style={s.appInfoVersion}>Versiyon 1.0.0</Text>
          <Text style={s.appInfoQuote}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
        </View>
      </ScrollView>

      {/* Banner Ad at bottom */}
      <BannerAd />
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Remove Ads Banner ──────────────────────────────────────────────────
  removeAdsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    padding: 16,
    borderWidth: 2,
    borderColor: '#C9A84C',
    backgroundColor: '#1B6B4A',
    overflow: 'hidden',
    position: 'relative',
    // Gold glow shadow
    shadowColor: '#C9A84C',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  removeAdsGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(201,168,76,0.08)',
    borderRadius: 18,
  },
  removeAdsIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(201,168,76,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.3)',
  },
  removeAdsBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.2,
  },
  removeAdsBannerSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  // ── Supporter Badge ─────────────────────────────────────────────────────
  supporterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    padding: 16,
    borderWidth: 2,
    borderColor: '#C9A84C',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#C9A84C',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  supporterBadgeGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(201,168,76,0.06)',
  },
  supporterFloral: {
    fontSize: 28,
  },
  supporterBadgeContent: {
    flex: 1,
  },
  supporterBadgeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#A07830',
  },
  supporterBadgeSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
