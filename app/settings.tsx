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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Shadow } from '@/constants/theme';
import { useTheme, THEMES, ThemeName } from '@/contexts/ThemeContext';
import {
  scheduleDhikrReminder,
  cancelDhikrReminders,
  isDhikrReminderEnabled,
  requestNotificationPermissions,
} from '@/lib/notifications';

const SETTINGS_KEY = '@islamimate_settings';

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
  city: '\u0130stanbul',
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
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [cityInput, setCityInput] = useState('');
  const [editingCity, setEditingCity] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY).then((val) => {
      if (val) {
        try {
          const saved = JSON.parse(val);
          setSettings({ ...DEFAULT_SETTINGS, ...saved });
          setCityInput(saved.city || DEFAULT_SETTINGS.city);
        } catch {}
      } else {
        setCityInput(DEFAULT_SETTINGS.city);
      }
    });
    // Sync dhikr reminder state
    isDhikrReminderEnabled().then((enabled) => {
      setSettings((prev) => ({ ...prev, dhikrReminder: enabled }));
    });
  }, []);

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
    if (theme.isPremium) {
      router.push('/premium');
      return;
    }
    await setTheme(name);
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
    <View style={[s.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Ayarlar</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>

        {/* 🎨 Theme Section */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>🎨 Tema Değiştir</Text>
          <View style={s.sectionCard}>
            <View style={s.themesGrid}>
              {THEME_ORDER.map((name) => {
                const theme = THEMES[name];
                const isActive = themeName === name;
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
                    {theme.isPremium && (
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
                <Text style={s.settingLabel}>G{'\u00FC'}nl{'\u00FC'}k Ayet</Text>
                <Text style={s.settingSubtitle}>Her g{'\u00FC'}n ayet bildirimi</Text>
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
                <Text style={s.settingLabel}>{'\u{1F4FF}'} Zikir Hat{'\u0131'}rlat{'\u0131'}c{'\u0131'}s{'\u0131'}</Text>
                <Text style={s.settingSubtitle}>Sabah ve ak{'\u015F'}am zikir bildirimi (etkile{'\u015F'}imli)</Text>
              </View>
              <Switch
                value={settings.dhikrReminder}
                onValueChange={async (v) => {
                  if (v) {
                    const hasPermission = await requestNotificationPermissions();
                    if (!hasPermission) {
                      Alert.alert('Bildirim \u0130zni', 'Zikir hat\u0131rlat\u0131c\u0131lar\u0131 i\u00E7in bildirim izni gereklidir.');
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

        {/* Premium Banner */}
        <TouchableOpacity
          style={[styles.premiumBanner, { borderColor: C.gold, backgroundColor: C.goldBg }]}
          onPress={() => router.push('/premium')}
          activeOpacity={0.85}
        >
          <View style={[styles.premiumIconWrap, { backgroundColor: C.gold + '22' }]}>
            <Ionicons name="sparkles" size={24} color={C.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.premiumBannerTitle, { color: C.goldDark }]}>Premium&apos;a Geç</Text>
            <Text style={[styles.premiumBannerSub, { color: C.textMuted }]}>Tüm özelliklere erişin</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.gold} />
        </TouchableOpacity>

        {/* App Info */}
        <View style={s.appInfo}>
          <Text style={s.appInfoTitle}>Islamimate</Text>
          <Text style={s.appInfoVersion}>Versiyon 1.0.0</Text>
          <Text style={s.appInfoQuote}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    ...Shadow.sm,
  },
  premiumIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumBannerTitle: { fontSize: 16, fontWeight: '700' },
  premiumBannerSub: { fontSize: 12, marginTop: 2 },
});
