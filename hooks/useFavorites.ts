import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FAVORITES_KEY = '@quran_favorites_v1';

export interface FavoriteVerse {
  surahNumber: number;
  surahName: string;
  verseNumber: number;
  arabic: string;
  turkish: string;
  savedAt: string;
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteVerse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(FAVORITES_KEY)
      .then((saved) => {
        if (saved) setFavorites(JSON.parse(saved) as FavoriteVerse[]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleFavorite = useCallback(
    async (verse: Omit<FavoriteVerse, 'savedAt'>) => {
      setFavorites((prev) => {
        const exists = prev.some(
          (f) =>
            f.surahNumber === verse.surahNumber &&
            f.verseNumber === verse.verseNumber
        );
        const next = exists
          ? prev.filter(
              (f) =>
                !(
                  f.surahNumber === verse.surahNumber &&
                  f.verseNumber === verse.verseNumber
                )
            )
          : [{ ...verse, savedAt: new Date().toISOString() }, ...prev];
        AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    []
  );

  const isFavorite = useCallback(
    (surahNumber: number, verseNumber: number) =>
      favorites.some(
        (f) => f.surahNumber === surahNumber && f.verseNumber === verseNumber
      ),
    [favorites]
  );

  return { favorites, loading, toggleFavorite, isFavorite };
}
