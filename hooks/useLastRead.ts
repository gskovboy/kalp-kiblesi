import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_READ_KEY = '@quran_last_read_v1';

export interface LastReadInfo {
  surahNumber: number;
  surahName: string;
  verseNumber: number;
  readAt: string;
}

export function useLastRead() {
  const [lastRead, setLastRead] = useState<LastReadInfo | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(LAST_READ_KEY)
      .then((saved) => {
        if (saved) setLastRead(JSON.parse(saved) as LastReadInfo);
      })
      .catch(() => {});
  }, []);

  const updateLastRead = useCallback(
    async (info: Omit<LastReadInfo, 'readAt'>) => {
      const data: LastReadInfo = { ...info, readAt: new Date().toISOString() };
      setLastRead(data);
      await AsyncStorage.setItem(LAST_READ_KEY, JSON.stringify(data)).catch(() => {});
    },
    []
  );

  return { lastRead, updateLastRead };
}
