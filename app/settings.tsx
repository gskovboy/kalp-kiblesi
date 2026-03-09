import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Shadow } from '@/constants/theme';
import { useTheme, THEMES, ThemeName } from '@/contexts/ThemeContext';
import { useSupporter } from '@/contexts/SupporterContext';
import {
  scheduleDhikrReminder,
  cancelDhikrReminders,
  isDhikrReminderEnabled,
  requestNotificationPermissions,
} from '@/lib/notifications';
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

const THEME_ORDER: ThemeName[] = ['zumrut', 'kabe', 'medine'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C, themeName, setTheme } = useTheme();
  const { isSupporter, isSupporterLoading, purchaseLifetime, restorePurchases } = useSupporter();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [cityInput, setCityInput] = useState('');
  const [editingCity, setEditingCity] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);

  useEffect(() => {
    loadSettings();
    isDhikrReminderEnabled().then((enabled) => {
      setSettings((prev) => ({ ...prev, dhikrReminder: enabled }));
    });
  }, []);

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

  const saveCity = () => {
    if (!cityInput.trim()) { Alert.alert('Hata', 'Şehir adı boş olamaz.'); return; }
    updateSetting('city', cityInput.trim());
    setEditingCity(false);
  };

  const handleThemeSelect = async (name: ThemeName) => {
    const theme = THEMES[name];
    if (theme.isPremium && !isSupporter) {
      router.push('/premium');
      return;
    }
    await setTheme(name);
  };

  const handleSupporterPurchase = async () => {
    try {
      setIsPurchasing(true);
      const success = await purchaseLifetime();
      if (success) {
        Alert.alert(
          '🌿 NurYolu Destekçisi Oldunuz!',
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
      await restorePurchases();
      Alert.alert('Başarılı', 'Satın almalarınız geri yüklendi.');
    } catch {
      Alert.alert('Hata', 'Geri yükleme başarısız oldu.');
    } finally {
      setIsPurchasing(false);
    }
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
    themesGrid: { flexDirection: 'row', gap: 10, padding: 14 },
    themeCard: { flex: 1, borderRadius: 14, padding: 12, borderWidth: 2, borderColor: C.border, backgroundColor: C.background, alignItems: 'center', gap: 8 },
    themeCardActive: { borderColor: C.gold },
    themePreviewRow: { flexDirection: 'row', gap: 3, marginBottom: 2 },
    themeColorDot: { width: 16, height: 16, borderRadius: 8 },
    themeEmoji: { fontSize: 22 },
    themeName: { fontSize: 13, fontWeight: '700', color: C.text },
    themeDesc: { fontSize: 10, color: C.textMuted, textAlign: 'center', lineHeight: 14 },
    themePremiumBadge: {
      backgroundColor: C.gold,
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      marginTop: 2,
    },
    themePremiumText: { fontSize: 9, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
    activeCheck: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: C.gold,
      alignItems: 'center',
      justifyContent: 'center',
    },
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
        {/* 🎨 Theme Section */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>🎨 Tema Değiştir</Text>
          <View style={s.sectionCard}>
            <View style={s.themesGrid}>
              {THEME_ORDER.map((name) => {
                const theme = THEMES[name];
                const isActive = themeName === name;
                const isLocked = theme.isPremium && !isSupporter;
                return (
                  <TouchableOpacity
                    key={name}
                    style={[s.themeCard, isActive && s.themeCardActive]}
                    onPress={() => handleThemeSelect(name)}
                    activeOpacity={0.7}
                  >
                    {isActive && (
                      <View style={s.activeCheck}>
                        <Ionicons name="checkmark" size={11} color="#fff" />
                      </View>
                    )}
                    <Text style={s.themeEmoji}>{theme.emoji}</Text>
                    <View style={s.themePreviewRow}>
                      {theme.preview.map((color, i) => (
                        <View key={i} style={[s.themeColorDot, { backgroundColor: color }]} />
                      ))}
                    </View>
                    <Text style={s.themeName}>{theme.label}</Text>
                    <Text style={s.themeDesc}>{theme.description}</Text>
                    {isLocked && (
                      <View style={s.themePremiumBadge}>
                        <Text style={s.themePremiumText}>PRO</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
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
                onValueChange={(v) => updateSetting('autoLocation', v)}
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
                      onPress={() => { updateSetting('city', c); setCityInput(c); setEditingCity(false); }}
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
          <View style={s.sectionCard}>
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Ezan Bildirimi</Text>
                <Text style={s.settingSubtitle}>Her namaz vakti bildir</Text>
              </View>
              <Switch
                value={settings.azanNotification}
                onValueChange={(v) => updateSetting('azanNotification', v)}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={s.divider} />
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Cuma Hatırlatıcısı</Text>
                <Text style={s.settingSubtitle}>Cuma günü özel bildirim</Text>
              </View>
              <Switch
                value={settings.fridayReminder}
                onValueChange={(v) => updateSetting('fridayReminder', v)}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={s.divider} />
            <View style={s.settingRow}>
              <View style={s.settingInfo}>
                <Text style={s.settingLabel}>Günlük Ayet</Text>
                <Text style={s.settingSubtitle}>Her gün ayet bildirimi</Text>
              </View>
              <Switch
                value={settings.dailyVerseNotification}
                onValueChange={(v) => updateSetting('dailyVerseNotification', v)}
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
                    if (!hasPermission) {
                      Alert.alert('Bildirim İzni', 'Zikir hatırlatıcıları için bildirim izni gereklidir.');
                      return;
                    }
                    await scheduleDhikrReminder();
                  } else {
                    await cancelDhikrReminders();
                  }
                  updateSetting('dhikrReminder', v);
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
          /* NurYolu Destekçisi Badge */
          <View style={[styles.supporterBadge, { backgroundColor: C.card }]}>
            <View style={styles.supporterBadgeGlow} />
            <Text style={styles.supporterFloral}>❁</Text>
            <View style={styles.supporterBadgeContent}>
              <Text style={styles.supporterBadgeTitle}>NurYolu Destekçisi</Text>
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

        {/* App Info */}
        <View style={s.appInfo}>
          <Text style={s.appInfoTitle}>NurYolu</Text>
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
