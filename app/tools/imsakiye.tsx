import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import {
  fetchPrayerTimes,
  fetchPrayerTimesForUserSettings,
  DailyPrayerTimes,
  timeToMinutes,
} from '@/lib/prayerTimes';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRAYER_DISPLAY = [
  { key: 'Imsak', label: 'İmsak', icon: '🌙' },
  { key: 'Sabah', label: 'Sabah', icon: '🌅' },
  { key: 'Gunes', label: 'Güneş', icon: '☀️' },
  { key: 'Ogle', label: 'Öğle', icon: '🌤️' },
  { key: 'Ikindi', label: 'İkindi', icon: '🌞' },
  { key: 'Aksam', label: 'Akşam', icon: '🌇' },
  { key: 'Yatsi', label: 'Yatsı', icon: '🌃' },
];

const CITIES = [
  { label: 'İstanbul', city: 'Istanbul', country: 'Turkey' },
  { label: 'Ankara', city: 'Ankara', country: 'Turkey' },
  { label: 'İzmir', city: 'Izmir', country: 'Turkey' },
  { label: 'Bursa', city: 'Bursa', country: 'Turkey' },
  { label: 'Antalya', city: 'Antalya', country: 'Turkey' },
  { label: 'Adana', city: 'Adana', country: 'Turkey' },
  { label: 'Konya', city: 'Konya', country: 'Turkey' },
  { label: 'Gaziantep', city: 'Gaziantep', country: 'Turkey' },
  { label: 'Kayseri', city: 'Kayseri', country: 'Turkey' },
  { label: 'Trabzon', city: 'Trabzon', country: 'Turkey' },
];

export default function ImsakiyeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [times, setTimes] = useState<DailyPrayerTimes | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState<{ label: string; city: string; country: string } | null>(null);
  const [showCityPicker, setShowCityPicker] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (selectedCity) {
          const t = await fetchPrayerTimes(selectedCity.city, selectedCity.country);
          setTimes({ ...t, city: selectedCity.label });
        } else {
          // Use saved settings city or GPS auto-location initially
          let val = await AsyncStorage.getItem('@nuryolu_settings');
          if (!val) val = await AsyncStorage.getItem('@islamimate_settings');
          const t = await fetchPrayerTimesForUserSettings();
          setTimes(t);
          if (val) {
            try {
              const saved = JSON.parse(val);
              if (!saved.autoLocation && saved.city) {
                const matched = CITIES.find(
                  (c) => c.label.toLocaleLowerCase('tr-TR') === String(saved.city).trim().toLocaleLowerCase('tr-TR')
                );
                if (matched) {
                  setSelectedCity(matched);
                }
              }
            } catch {}
          }
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [selectedCity]);

  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const isCurrentPrayer = (key: string): boolean => {
    if (!times) return false;
    const timeMap: { [k: string]: string } = {
      Imsak: times.Imsak,
      Sabah: times.Sabah,
      Gunes: times.Gunes,
      Ogle: times.Ogle,
      Ikindi: times.Ikindi,
      Aksam: times.Aksam,
      Yatsi: times.Yatsi,
    };
    const sorted = PRAYER_DISPLAY.map((p) => ({ key: p.key, mins: timeToMinutes(timeMap[p.key] || '00:00') }));
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (currentMins >= sorted[i].mins) {
        return sorted[i].key === key;
      }
    }
    return key === 'Yatsi';
  };

  const today = new Date();
  const dateStr = today.toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const activeCityLabel = selectedCity?.label ?? times?.city ?? 'İstanbul';

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: C.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.card }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>İmsakiye</Text>
        <TouchableOpacity
          style={[styles.cityBtn, { backgroundColor: C.green50, borderColor: C.green100 }]}
          onPress={() => setShowCityPicker((v) => !v)}
        >
          <Ionicons name="location-outline" size={16} color={C.primary} />
          <Text style={[styles.cityBtnText, { color: C.primary }]}>{activeCityLabel}</Text>
          <Ionicons name="chevron-down" size={14} color={C.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* City Picker */}
        {showCityPicker && (
          <View style={[styles.cityPicker, { backgroundColor: C.card, borderColor: C.border }]}>
            {CITIES.map((c) => (
              <TouchableOpacity
                key={c.city}
                style={[styles.cityOption, selectedCity?.city === c.city && { backgroundColor: C.green50 }]}
                onPress={() => { setSelectedCity(c); setShowCityPicker(false); }}
              >
                <Text style={[styles.cityOptionText, { color: C.text }, selectedCity?.city === c.city && { color: C.primary, fontWeight: '700' }]}>
                  {c.label}
                </Text>
                {selectedCity?.city === c.city && <Ionicons name="checkmark" size={16} color={C.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Date Header */}
        <View style={[styles.dateCard, { backgroundColor: C.primary }]}>
          <Text style={styles.dateText}>{dateStr}</Text>
          <Text style={styles.cityText}>{activeCityLabel}</Text>
        </View>

        {loading ? (
          <View style={styles.loadingArea}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={[styles.loadingText, { color: C.textMuted }]}>Namaz vakitleri yükleniyor...</Text>
          </View>
        ) : (
          <View style={[styles.timesCard, { backgroundColor: C.card, borderColor: C.border }]}>
            {PRAYER_DISPLAY.map((prayer, idx) => {
              const timeMap: { [k: string]: string } = {
                Imsak: times?.Imsak ?? '',
                Sabah: times?.Sabah ?? '',
                Gunes: times?.Gunes ?? '',
                Ogle: times?.Ogle ?? '',
                Ikindi: times?.Ikindi ?? '',
                Aksam: times?.Aksam ?? '',
                Yatsi: times?.Yatsi ?? '',
              };
              const isCurrent = isCurrentPrayer(prayer.key);
              return (
                <View key={prayer.key}>
                  <View style={[styles.prayerRow, isCurrent && { backgroundColor: C.green50 }]}>
                    <Text style={styles.prayerIcon}>{prayer.icon}</Text>
                    <Text style={[styles.prayerLabel, { color: C.text }, isCurrent && { color: C.primary, fontWeight: '700' }]}>
                      {prayer.label}
                    </Text>
                    {isCurrent && (
                      <View style={[styles.nowBadge, { backgroundColor: C.primary }]}>
                        <Text style={styles.nowBadgeText}>ŞİMDİ</Text>
                      </View>
                    )}
                    <Text style={[styles.prayerTime, { color: C.text }, isCurrent && { color: C.primary, fontSize: 20 }]}>
                      {timeMap[prayer.key] || '--:--'}
                    </Text>
                  </View>
                  {idx < PRAYER_DISPLAY.length - 1 && <View style={[styles.divider, { backgroundColor: C.divider }]} />}
                </View>
              );
            })}
          </View>
        )}

        {/* Info note */}
        <View style={styles.infoNote}>
          <Ionicons name="information-circle-outline" size={16} color={C.textMuted} />
          <Text style={[styles.infoNoteText, { color: C.textMuted }]}>
            Vakitler Diyanet İşleri Başkanlığı hesaplama yöntemine göre hesaplanmaktadır.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  cityBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1 },
  cityBtnText: { fontSize: 13, fontWeight: '600' },
  scrollContent: { padding: 20, gap: 14 },
  cityPicker: { borderRadius: 16, overflow: 'hidden', ...Shadow.sm, borderWidth: 1 },
  cityOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  cityOptionText: { fontSize: 15, fontWeight: '500' },
  dateCard: { borderRadius: 16, padding: 16, ...Shadow.md },
  dateText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  cityText: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  loadingArea: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  loadingText: { fontSize: 14 },
  timesCard: { borderRadius: 20, overflow: 'hidden', ...Shadow.sm, borderWidth: 1 },
  prayerRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  prayerIcon: { fontSize: 22, width: 32 },
  prayerLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
  nowBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  nowBadgeText: { fontSize: 9, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  prayerTime: { fontSize: 18, fontWeight: '700' },
  divider: { height: 1, marginHorizontal: 16 },
  infoNote: { flexDirection: 'row', gap: 8, padding: 4 },
  infoNoteText: { flex: 1, fontSize: 12, lineHeight: 18 },
});
