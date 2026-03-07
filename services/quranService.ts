import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://api.alquran.cloud/v1';
const EDITIONS = 'quran-uthmani,tr.diyanet';

export interface ParsedVerse {
  number: number;
  arabic: string;
  turkish: string;
}

interface RawAyah {
  number: number;
  numberInSurah: number;
  text: string;
}

const CACHE_VERSION = 'v1_';

export async function fetchSurahVerses(surahNumber: number): Promise<ParsedVerse[]> {
  const cacheKey = `@quran_surah_${CACHE_VERSION}${surahNumber}`;

  try {
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) {
      return JSON.parse(cached) as ParsedVerse[];
    }
  } catch {
    // cache miss — proceed to fetch
  }

  const response = await fetch(
    `${BASE_URL}/surah/${surahNumber}/editions/${EDITIONS}`,
    { headers: { Accept: 'application/json' } }
  );

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json = await response.json() as {
    code: number;
    data: Array<{ ayahs: RawAyah[] }>;
  };

  if (json.code !== 200 || !Array.isArray(json.data) || json.data.length < 2) {
    throw new Error('Unexpected API response shape');
  }

  const arabicAyahs = json.data[0].ayahs;
  const turkishAyahs = json.data[1].ayahs;

  const verses: ParsedVerse[] = arabicAyahs.map((ayah, idx) => ({
    number: ayah.numberInSurah,
    arabic: ayah.text,
    turkish: turkishAyahs[idx]?.text ?? '',
  }));

  try {
    await AsyncStorage.setItem(cacheKey, JSON.stringify(verses));
  } catch {
    // non-critical
  }

  return verses;
}
