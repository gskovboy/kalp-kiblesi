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
import { Colors, Shadow } from '@/constants/theme';

const SETTINGS_KEY = '@islamimate_settings';

interface Settings {
  city: string;
  autoLocation: boolean;
  azanNotification: boolean;
  fridayReminder: boolean;
  dailyVerseNotification: boolean;
  theme: 'light' | 'dark' | 'auto';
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
  theme: 'light',
  showPrayerWidget: true,
  showNameWidget: true,
  showDuaWidget: true,
};

const CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Kayseri', 'Trabzon'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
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

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ayarlar</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Location Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Konum</Text>
          <View style={styles.sectionCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Otomatik Konum</Text>
                <Text style={styles.settingSubtitle}>GPS ile konum al</Text>
              </View>
              <Switch
                value={settings.autoLocation}
                onValueChange={(v) => updateSetting('autoLocation', v)}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={styles.divider} />
            {!settings.autoLocation && (
              <View>
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <Text style={styles.settingLabel}>Şehir</Text>
                    <Text style={styles.settingSubtitle}>Namaz vakitleri için şehir</Text>
                  </View>
                  {!editingCity ? (
                    <TouchableOpacity style={styles.cityValue} onPress={() => setEditingCity(true)}>
                      <Text style={styles.cityValueText}>{settings.city}</Text>
                      <Ionicons name="pencil-outline" size={14} color={Colors.primary} />
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.cityEdit}>
                      <TextInput
                        style={styles.cityInput}
                        value={cityInput}
                        onChangeText={setCityInput}
                        autoFocus
                        placeholder="Şehir adı"
                        placeholderTextColor={Colors.textMuted}
                      />
                      <TouchableOpacity style={styles.saveBtn} onPress={saveCity}>
                        <Ionicons name="checkmark" size={18} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
                <View style={styles.divider} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.citiesRow}>
                  {CITIES.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.cityChip, settings.city === c && styles.cityChipActive]}
                      onPress={() => { updateSetting('city', c); setCityInput(c); setEditingCity(false); }}
                    >
                      <Text style={[styles.cityChipText, settings.city === c && styles.cityChipTextActive]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔔 Bildirimler</Text>
          <View style={styles.sectionCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Ezan Bildirimi</Text>
                <Text style={styles.settingSubtitle}>Her namaz vakti bildir</Text>
              </View>
              <Switch
                value={settings.azanNotification}
                onValueChange={(v) => updateSetting('azanNotification', v)}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Cuma Hatırlatıcısı</Text>
                <Text style={styles.settingSubtitle}>Cuma günü özel bildirim</Text>
              </View>
              <Switch
                value={settings.fridayReminder}
                onValueChange={(v) => updateSetting('fridayReminder', v)}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Günlük Ayet</Text>
                <Text style={styles.settingSubtitle}>Her gün ayet bildirimi</Text>
              </View>
              <Switch
                value={settings.dailyVerseNotification}
                onValueChange={(v) => updateSetting('dailyVerseNotification', v)}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor="#fff"
              />
            </View>
          </View>
        </View>

        {/* Widget Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏠 Ana Sayfa Widgetları</Text>
          <View style={styles.sectionCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Namaz Vakitleri</Text>
                <Text style={styles.settingSubtitle}>Ana sayfada vakitler</Text>
              </View>
              <Switch
                value={settings.showPrayerWidget}
                onValueChange={(v) => updateSetting('showPrayerWidget', v)}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Günün İsmi</Text>
                <Text style={styles.settingSubtitle}>Esmaül Hüsna kartı</Text>
              </View>
              <Switch
                value={settings.showNameWidget}
                onValueChange={(v) => updateSetting('showNameWidget', v)}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor="#fff"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Günün Duası</Text>
                <Text style={styles.settingSubtitle}>Günlük dua kartı</Text>
              </View>
              <Switch
                value={settings.showDuaWidget}
                onValueChange={(v) => updateSetting('showDuaWidget', v)}
                trackColor={{ false: Colors.border, true: Colors.primary }}
                thumbColor="#fff"
              />
            </View>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={styles.appInfoTitle}>Islamimate</Text>
          <Text style={styles.appInfoVersion}>Versiyon 1.0.0</Text>
          <Text style={styles.appInfoQuote}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: Colors.text },
  scrollContent: { padding: 20, gap: 20 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  sectionCard: { backgroundColor: Colors.card, borderRadius: 16, overflow: 'hidden', ...Shadow.sm, borderWidth: 1, borderColor: Colors.border },
  settingRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  settingSubtitle: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.divider, marginHorizontal: 14 },
  cityValue: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.green50, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  cityValueText: { fontSize: 14, color: Colors.primary, fontWeight: '600' },
  cityEdit: { flexDirection: 'row', gap: 6 },
  cityInput: { flex: 1, backgroundColor: Colors.background, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14, color: Colors.text, borderWidth: 1, borderColor: Colors.border },
  saveBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  citiesRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  cityChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  cityChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  cityChipText: { fontSize: 12, color: Colors.textLight, fontWeight: '500' },
  cityChipTextActive: { color: '#fff', fontWeight: '700' },
  appInfo: { alignItems: 'center', paddingVertical: 20, gap: 4 },
  appInfoTitle: { fontSize: 18, fontWeight: '700', color: Colors.primary },
  appInfoVersion: { fontSize: 13, color: Colors.textMuted },
  appInfoQuote: { fontSize: 18, color: Colors.gold, marginTop: 8 },
});
