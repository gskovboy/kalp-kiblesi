import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const SETTINGS_KEY = '@nuryolu_settings';
const SETTINGS_KEY_OLD = '@islamimate_settings';

export interface PrayerTime {
  name: string;
  displayName: string;
  time: string;
  minutes: number;
}

export interface DailyPrayerTimes {
  Imsak: string;
  Sabah: string;
  Gunes: string;
  Ogle: string;
  Ikindi: string;
  Aksam: string;
  Yatsi: string;
  city: string;
}

export interface DatedPrayerTimes {
  date: Date;
  times: DailyPrayerTimes;
}

// Default prayer times for Istanbul (approximate)
const DEFAULT_TIMES: DailyPrayerTimes = {
  Imsak: '05:10',
  Sabah: '05:30',
  Gunes: '07:05',
  Ogle: '12:45',
  Ikindi: '15:50',
  Aksam: '18:20',
  Yatsi: '19:45',
  city: 'İstanbul',
};

export function getDefaultPrayerTimes(): DailyPrayerTimes {
  return DEFAULT_TIMES;
}

function normalizeCityName(city: string): string {
  return city
    .trim()
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 'S')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'G')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'U')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'O')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'C')
    .replace(/ç/g, 'c');
}

function mapAladhanTimings(timings: Record<string, string>, city: string): DailyPrayerTimes {
  const formatTime = (t?: string, fallback = '00:00') => {
    const clean = (t || fallback).trim();
    const match = clean.match(/\d{2}:\d{2}/);
    return match ? match[0] : fallback;
  };

  return {
    Imsak: formatTime(timings.Imsak || timings.Fajr, '05:10'),
    Sabah: formatTime(timings.Fajr, '05:30'),
    Gunes: formatTime(timings.Sunrise, '07:05'),
    Ogle: formatTime(timings.Dhuhr, '12:45'),
    Ikindi: formatTime(timings.Asr, '15:50'),
    Aksam: formatTime(timings.Maghrib, '18:20'),
    Yatsi: formatTime(timings.Isha, '19:45'),
    city,
  };
}

export async function fetchPrayerTimes(city: string = 'Istanbul', country: string = 'Turkey'): Promise<DailyPrayerTimes> {
  try {
    const apiCity = normalizeCityName(city);
    const response = await fetch(
      `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(apiCity)}&country=${encodeURIComponent(country)}&method=13`
    );
    if (!response.ok) throw new Error('API error');
    const json = await response.json();
    const timings = json.data?.timings;
    if (!timings) throw new Error('No timings data');
    return mapAladhanTimings(timings, city);
  } catch {
    return { ...DEFAULT_TIMES, city };
  }
}

export async function fetchPrayerTimesByCoords(
  latitude: number,
  longitude: number,
  cityLabel: string = 'Konumum'
): Promise<DailyPrayerTimes> {
  try {
    const response = await fetch(
      `https://api.aladhan.com/v1/timings?latitude=${latitude}&longitude=${longitude}&method=13`
    );
    if (!response.ok) throw new Error('API error');
    const json = await response.json();
    const timings = json.data?.timings;
    if (!timings) throw new Error('No timings data');
    return mapAladhanTimings(timings, cityLabel);
  } catch {
    return { ...DEFAULT_TIMES, city: cityLabel };
  }
}

interface ResolvedUserLocation {
  mode: 'coords' | 'city';
  city: string;
  latitude?: number;
  longitude?: number;
}

async function resolveSavedLocation(): Promise<ResolvedUserLocation> {
  let savedCity = 'İstanbul';
  let autoLocation = false;

  try {
    let val = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!val) val = await AsyncStorage.getItem(SETTINGS_KEY_OLD);
    if (val) {
      const parsed = JSON.parse(val);
      if (parsed.city) savedCity = parsed.city;
      if (typeof parsed.autoLocation === 'boolean') autoLocation = parsed.autoLocation;
    }
  } catch {
    // Use defaults
  }

  if (autoLocation) {
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const lastKnown = await Location.getLastKnownPositionAsync();
        const loc =
          lastKnown ||
          (await Promise.race([
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
          ]));
        if (loc?.coords) {
          let label = savedCity;
          try {
            const [place] = await Location.reverseGeocodeAsync({
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
            });
            label = place?.city || place?.subregion || place?.region || savedCity;
          } catch {
            // Keep savedCity label
          }
          return {
            mode: 'coords',
            city: label,
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
        }
      }
    } catch {
      // Fallback to city
    }
  }

  return { mode: 'city', city: savedCity };
}

export async function fetchPrayerTimesForUserSettings(): Promise<DailyPrayerTimes> {
  const loc = await resolveSavedLocation();
  if (loc.mode === 'coords' && loc.latitude != null && loc.longitude != null) {
    return fetchPrayerTimesByCoords(loc.latitude, loc.longitude, loc.city);
  }
  return fetchPrayerTimes(loc.city, 'Turkey');
}

function formatDateKey(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}-${m}-${y}`;
}

async function fetchMonthCalendar(
  year: number,
  month: number,
  loc: ResolvedUserLocation
): Promise<Map<string, DailyPrayerTimes>> {
  const result = new Map<string, DailyPrayerTimes>();
  try {
    const url =
      loc.mode === 'coords' && loc.latitude != null && loc.longitude != null
        ? `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${loc.latitude}&longitude=${loc.longitude}&method=13`
        : `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(
            normalizeCityName(loc.city)
          )}&country=Turkey&method=13`;

    const response = await fetch(url);
    if (!response.ok) return result;
    const json = await response.json();
    const days = Array.isArray(json?.data) ? json.data : [];
    for (const entry of days) {
      const dateKey = entry?.date?.gregorian?.date as string | undefined;
      const timings = entry?.timings as Record<string, string> | undefined;
      if (dateKey && timings) {
        result.set(dateKey, mapAladhanTimings(timings, loc.city));
      }
    }
  } catch {
    // Return partial/empty map on failure
  }
  return result;
}

export async function fetchUpcomingPrayerTimes(days: number = 7): Promise<DatedPrayerTimes[]> {
  const loc = await resolveSavedLocation();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monthKeys = new Set<string>();
  const targetDates: Date[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    targetDates.push(d);
    monthKeys.add(`${d.getFullYear()}-${d.getMonth() + 1}`);
  }

  const calendarMap = new Map<string, DailyPrayerTimes>();
  await Promise.all(
    Array.from(monthKeys).map(async (key) => {
      const [y, m] = key.split('-').map(Number);
      const map = await fetchMonthCalendar(y, m, loc);
      map.forEach((v, k) => calendarMap.set(k, v));
    })
  );

  // Fallback to single-day fetch if calendar failed
  let fallbackTimes: DailyPrayerTimes | null = null;
  if (calendarMap.size === 0) {
    fallbackTimes =
      loc.mode === 'coords' && loc.latitude != null && loc.longitude != null
        ? await fetchPrayerTimesByCoords(loc.latitude, loc.longitude, loc.city)
        : await fetchPrayerTimes(loc.city, 'Turkey');
  }

  return targetDates.map((d) => ({
    date: d,
    times:
      calendarMap.get(formatDateKey(d)) ||
      fallbackTimes || { ...DEFAULT_TIMES, city: loc.city },
  }));
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function getCurrentPrayerIndex(times: DailyPrayerTimes): number {
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const prayerMins = [
    timeToMinutes(times.Sabah),
    timeToMinutes(times.Ogle),
    timeToMinutes(times.Ikindi),
    timeToMinutes(times.Aksam),
    timeToMinutes(times.Yatsi),
  ];

  for (let i = prayerMins.length - 1; i >= 0; i--) {
    if (currentMins >= prayerMins[i]) return i;
  }
  return 4; // After isha = still isha (prev day)
}

export function getNextPrayer(times: DailyPrayerTimes): { name: string; time: string; countdown: string } {
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const prayers = [
    { name: 'Sabah', time: times.Sabah },
    { name: 'Öğle', time: times.Ogle },
    { name: 'İkindi', time: times.Ikindi },
    { name: 'Akşam', time: times.Aksam },
    { name: 'Yatsı', time: times.Yatsi },
  ];

  for (const prayer of prayers) {
    const prayerMins = timeToMinutes(prayer.time);
    if (prayerMins > currentMins) {
      const diff = prayerMins - currentMins;
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      const countdown = h > 0 ? `${h} saat ${m} dakika` : `${m} dakika`;
      return { name: prayer.name, time: prayer.time, countdown };
    }
  }

  // Next is Sabah tomorrow
  const tomorrowSabahMins = timeToMinutes(times.Sabah) + 24 * 60;
  const diff = tomorrowSabahMins - currentMins;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return {
    name: 'Sabah',
    time: times.Sabah,
    countdown: h > 0 ? `${h} saat ${m} dakika` : `${m} dakika`,
  };
}

export function getPrayerList(times: DailyPrayerTimes): PrayerTime[] {
  return [
    { name: 'Sabah', displayName: 'Sabah', time: times.Sabah, minutes: timeToMinutes(times.Sabah) },
    { name: 'Gunes', displayName: 'Güneş', time: times.Gunes, minutes: timeToMinutes(times.Gunes) },
    { name: 'Ogle', displayName: 'Öğle', time: times.Ogle, minutes: timeToMinutes(times.Ogle) },
    { name: 'Ikindi', displayName: 'İkindi', time: times.Ikindi, minutes: timeToMinutes(times.Ikindi) },
    { name: 'Aksam', displayName: 'Akşam', time: times.Aksam, minutes: timeToMinutes(times.Aksam) },
    { name: 'Yatsi', displayName: 'Yatsı', time: times.Yatsi, minutes: timeToMinutes(times.Yatsi) },
  ];
}
