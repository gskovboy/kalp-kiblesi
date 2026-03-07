import AsyncStorage from '@react-native-async-storage/async-storage';

const ZIKIR_TOTAL_KEY = '@islamimate_zikir_total';
const AMIN_TOTAL_KEY = '@islamimate_amin_total';

export async function getZikirTotal(): Promise<number> {
  try {
    const val = await AsyncStorage.getItem(ZIKIR_TOTAL_KEY);
    return val ? parseInt(val, 10) : 0;
  } catch {
    return 0;
  }
}

export async function incrementZikirTotal(amount: number = 1): Promise<number> {
  try {
    const current = await getZikirTotal();
    const newTotal = current + amount;
    await AsyncStorage.setItem(ZIKIR_TOTAL_KEY, String(newTotal));
    return newTotal;
  } catch {
    return 0;
  }
}

export async function getAminTotal(): Promise<number> {
  try {
    const val = await AsyncStorage.getItem(AMIN_TOTAL_KEY);
    return val ? parseInt(val, 10) : 0;
  } catch {
    return 0;
  }
}

export async function incrementAminTotal(): Promise<number> {
  try {
    const current = await getAminTotal();
    const newTotal = current + 1;
    await AsyncStorage.setItem(AMIN_TOTAL_KEY, String(newTotal));
    return newTotal;
  } catch {
    return 0;
  }
}
