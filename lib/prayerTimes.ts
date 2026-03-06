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

export async function fetchPrayerTimes(city: string = 'Istanbul', country: string = 'Turkey'): Promise<DailyPrayerTimes> {
  try {
    const response = await fetch(
      `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=13`
    );
    if (!response.ok) throw new Error('API error');
    const json = await response.json();
    const timings = json.data?.timings;
    if (!timings) throw new Error('No timings data');

    const formatTime = (t: string) => t.substring(0, 5);

    return {
      Imsak: formatTime(timings.Imsak || timings.Fajr || '05:10'),
      Sabah: formatTime(timings.Fajr || '05:30'),
      Gunes: formatTime(timings.Sunrise || '07:05'),
      Ogle: formatTime(timings.Dhuhr || '12:45'),
      Ikindi: formatTime(timings.Asr || '15:50'),
      Aksam: formatTime(timings.Maghrib || '18:20'),
      Yatsi: formatTime(timings.Isha || '19:45'),
      city,
    };
  } catch {
    return { ...DEFAULT_TIMES, city };
  }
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
    countdown: h > 0 ? `${h} saat ${m} dakika` : `${m} dakika`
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
