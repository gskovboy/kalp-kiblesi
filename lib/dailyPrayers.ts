import AsyncStorage from '@react-native-async-storage/async-storage';

const DAILY_PRAYERS_KEY = '@islamimate_daily_prayers';

export interface DailyPrayerRecord {
  date: string;
  prayers: {
    sabah: boolean;
    ogle: boolean;
    ikindi: boolean;
    aksam: boolean;
    yatsi: boolean;
    vitir: boolean;
  };
}

export type PrayerKey = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi' | 'vitir';

export const DAILY_PRAYER_LIST: { key: PrayerKey; label: string; arabic: string; icon: string }[] = [
  { key: 'sabah', label: 'Sabah', arabic: 'الفجر', icon: '🌅' },
  { key: 'ogle', label: 'Öğle', arabic: 'الظهر', icon: '☀️' },
  { key: 'ikindi', label: 'İkindi', arabic: 'العصر', icon: '🌤' },
  { key: 'aksam', label: 'Akşam', arabic: 'المغرب', icon: '🌇' },
  { key: 'yatsi', label: 'Yatsı', arabic: 'العشاء', icon: '🌙' },
  { key: 'vitir', label: 'Vitir', arabic: 'الوتر', icon: '⭐' },
];

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export async function getTodayPrayers(): Promise<DailyPrayerRecord> {
  const today = getTodayKey();
  try {
    const stored = await AsyncStorage.getItem(DAILY_PRAYERS_KEY);
    if (stored) {
      const parsed: DailyPrayerRecord = JSON.parse(stored);
      if (parsed.date === today) {
        return parsed;
      }
    }
  } catch {}
  return {
    date: today,
    prayers: {
      sabah: false,
      ogle: false,
      ikindi: false,
      aksam: false,
      yatsi: false,
      vitir: false,
    },
  };
}

export async function togglePrayer(key: PrayerKey, value: boolean): Promise<DailyPrayerRecord> {
  const record = await getTodayPrayers();
  const updated: DailyPrayerRecord = {
    ...record,
    prayers: { ...record.prayers, [key]: value },
  };
  await AsyncStorage.setItem(DAILY_PRAYERS_KEY, JSON.stringify(updated));
  return updated;
}

export function getCompletedCount(record: DailyPrayerRecord): number {
  return Object.values(record.prayers).filter(Boolean).length;
}
