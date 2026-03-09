import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Alert } from 'react-native';
import { adapty } from 'react-native-adapty';
import type { AdaptyPaywallProduct } from 'react-native-adapty';

const ADAPTY_API_KEY = process.env.EXPO_PUBLIC_ADAPTY_API_KEY ?? '';
const PLACEMENT_ID = process.env.EXPO_PUBLIC_ADAPTY_PLACEMENT_ID ?? 'default';

interface SupporterContextValue {
  isSupporter: boolean;
  isSupporterLoading: boolean;
  lifetimeProduct: AdaptyPaywallProduct | null;
  lifetimePriceString: string;
  checkSupporterStatus: () => Promise<void>;
  purchaseLifetime: () => Promise<boolean>;
  restorePurchases: () => Promise<boolean>;
}

const SupporterContext = createContext<SupporterContextValue>({
  isSupporter: false,
  isSupporterLoading: true,
  lifetimeProduct: null,
  lifetimePriceString: '₺199',
  checkSupporterStatus: async () => {},
  purchaseLifetime: async () => false,
  restorePurchases: async () => false,
});

export function SupporterProvider({ children }: { children: ReactNode }) {
  const [isSupporter, setIsSupporter] = useState(false);
  const [isSupporterLoading, setIsSupporterLoading] = useState(true);
  const [lifetimeProduct, setLifetimeProduct] = useState<AdaptyPaywallProduct | null>(null);
  const [lifetimePriceString, setLifetimePriceString] = useState('₺199');

  useEffect(() => {
    initAdapty();
  }, []);

  const initAdapty = async () => {
    try {
      if (ADAPTY_API_KEY) {
        await adapty.activate(ADAPTY_API_KEY, {
          __ignoreActivationOnFastRefresh: __DEV__,
        });
      }
      await checkSupporterStatus();
      try {
        const pw = await adapty.getPaywall(PLACEMENT_ID);
        const prods = await adapty.getPaywallProducts(pw);
        // Prefer non_consumable (lifetime) product, fallback to any non-subscription
        const lifetime =
          prods.find((p) => p.productType === 'non_consumable') ??
          prods.find((p) => !p.subscription) ??
          prods[0] ??
          null;
        setLifetimeProduct(lifetime);
        if (lifetime?.price?.localizedString) {
          setLifetimePriceString(lifetime.price.localizedString);
        }
      } catch {
        // Products not available, use fallback price
      }
    } catch {
      // Adapty not configured
    } finally {
      setIsSupporterLoading(false);
    }
  };

  const checkSupporterStatus = async () => {
    try {
      const profile = await adapty.getProfile();
      const access = profile?.accessLevels?.['premium'];
      setIsSupporter(!!access?.isActive);
    } catch {
      setIsSupporter(false);
    }
  };

  const purchaseLifetime = async (): Promise<boolean> => {
    if (!lifetimeProduct) {
      // Fallback for development
      Alert.alert(
        '✨ NurYolu Destekçisi Oldunuz!',
        'Hayırlı olsun! Tüm özelliklere erişiminiz açıldı ve reklamlar kaldırıldı.',
        [{ text: 'Teşekkürler' }]
      );
      setIsSupporter(true);
      return true;
    }
    try {
      const result = await adapty.makePurchase(lifetimeProduct);
      if (result.type === 'success') {
        setIsSupporter(true);
        return true;
      }
      return false;
    } catch (err) {
      throw err;
    }
  };

  const restorePurchases = async (): Promise<boolean> => {
    try {
      await adapty.restorePurchases();
      await checkSupporterStatus();
      return true;
    } catch {
      return false;
    }
  };

  return (
    <SupporterContext.Provider
      value={{
        isSupporter,
        isSupporterLoading,
        lifetimeProduct,
        lifetimePriceString,
        checkSupporterStatus,
        purchaseLifetime,
        restorePurchases,
      }}
    >
      {children}
    </SupporterContext.Provider>
  );
}

export function useSupporter() {
  return useContext(SupporterContext);
}
