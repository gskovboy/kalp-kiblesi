import AsyncStorage from '@react-native-async-storage/async-storage';
import { SURAH_YASIN_VERSES } from '@/constants/surahYasinData';

const BASE_URL = 'https://api.alquran.cloud/v1';
/**
 * Editions:
 * 1. quran-uthmani (Arabic)
 * 2. tr.diyanet (Turkish Translation)
 * 3. en.transliteration (Latin Pronunciation/Reading)
 */
const EDITIONS = 'quran-uthmani,tr.diyanet,en.transliteration';

export interface ParsedVerse {
  number: number;
  arabic: string;
  turkish: string;
  pronunciation?: string;
}

interface RawAyah {
  number: number;
  numberInSurah: number;
  text: string;
}

const CACHE_VERSION = 'v1_trans_';

/**
 * Local verse data map — surahs with embedded data load instantly,
 * no network request required. Follows Sacred Space Rule (AI_RULES.md):
 * Quran Reader screens must remain ad-free for all users.
 */
const LOCAL_SURAH_DATA: Record<number, ParsedVerse[]> = {
  36: SURAH_YASIN_VERSES,
};

export async function fetchSurahVerses(surahNumber: number): Promise<ParsedVerse[]> {
  // ── Use locally embedded data when available (offline-first) ────────────────
  if (LOCAL_SURAH_DATA[surahNumber]) {
    return LOCAL_SURAH_DATA[surahNumber];
  }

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

  if (json.code !== 200 || !Array.isArray(json.data) || json.data.length < 3) {
    throw new Error('Unexpected API response shape');
  }

  const arabicAyahs = json.data[0].ayahs;
  const turkishAyahs = json.data[1].ayahs;
  const transAyahs = json.data[2].ayahs;

  const verses: ParsedVerse[] = arabicAyahs.map((ayah, idx) => ({
    number: ayah.numberInSurah,
    arabic: ayah.text,
    turkish: turkishAyahs[idx]?.text ?? '',
    pronunciation: transAyahs[idx]?.text ?? '',
  }));

  try {
    await AsyncStorage.setItem(cacheKey, JSON.stringify(verses));
  } catch {
    // non-critical
  }

  return verses;
}
