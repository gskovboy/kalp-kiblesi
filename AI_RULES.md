# AI_RULES.md — NurYolu Project Guidelines

Bu dosya, NurYolu projesinde çalışan her geliştirici ve yapay zeka aracı için bağlayıcı bir kılavuz niteliği taşımaktadır. Aşağıdaki kurallara eksiksiz uyulması zorunludur.

---

## 1. Tech Stack

- **React Native with Expo (Managed Workflow)** — Tüm mobil geliştirme Expo Managed Workflow üzerinden yürütülür; bare workflow'a geçiş yapılmaz.
- **TypeScript** — Katı tip güvenliği için strict mod etkinleştirilmiş TypeScript kullanılır. `any` tipinden kaçınılır.
- **Expo Router** — Dosya tabanlı navigasyon için Expo Router kullanılır. Tüm ekranlar `app/` dizini altında tanımlanır.
- **Lucide React Native** — Tüm ikonlar için yalnızca Lucide React Native kütüphanesi kullanılır. Başka ikon kütüphaneleri eklenmez.
- **React Native Google Mobile Ads** — Uygulama içi reklam monetizasyonu için kullanılır. Yalnızca iOS ve Android platformlarında çalışır.
- **Context API** — Global durum yönetimi için React'in yerleşik Context API'si kullanılır (örn. `SupporterContext`). Redux veya MobX gibi üçüncü taraf state management kütüphaneleri eklenmez.
- **Newell AI Gateway** — Tüm yapay zeka destekli özellikler (Hacı AI dahil) yalnızca Newell AI Gateway üzerinden gerçekleştirilir.
- **react-native-safe-area-context** — Tüm navigasyon barlarında ve kenar boşluklarında `useSafeAreaInsets()` kullanılır.
- **Expo Linear Gradient** — Arka plan ve kart degradeleri için `expo-linear-gradient` tercih edilir.
- **AsyncStorage** — Yerel veri kalıcılığı için `@react-native-async-storage/async-storage` kullanılır.

---

## 2. Library Usage & Implementation Rules

### 📱 Ads (Reklam Entegrasyonu)

- **Platform-Specific Files:** `react-native-google-mobile-ads` gibi native-only kütüphaneler kullanılırken web build hatalarını önlemek için mutlaka platform-specific dosya uzantıları kullanılır:
  - `.native.tsx` → Mobil (iOS/Android) implementasyon
  - `.tsx` → Web için boş stub (null döner)

- **Supporter Kontrolü:** Tüm reklam bileşenleri `SupporterContext`'ten gelen `isSupporter` bayrağını kontrol etmelidir. `isSupporter === true` ise bileşen `null` döndürmelidir ve reklam SDK'sı asla başlatılmamalıdır.

  ```tsx
  const { isSupporter } = useSupporter();
  if (isSupporter) return null;
  ```

### 🕌 Sacred Space Rule (Kutsal Alan Kuralı)

Aşağıdaki ekranlarda hiçbir koşulda reklam gösterilemez (Banner, Interstitial veya Rewarded):

- **Kuran Okuyucu** (Quran Reader)
- **Namaz Vakitleri** (Prayer Times)
- **Zikirmatik**

Bu kural, uygulamanın manevi odağını ve kullanıcı deneyiminin bütünlüğünü korumak için zorunludur. İstisna tanınmaz.

### 🤖 AI Features (Yapay Zeka Özellikleri)

- Tüm AI destekli özellikler için yalnızca **Newell AI Gateway** kullanılır.
- OpenAI, Anthropic, Google Gemini veya herhangi bir harici API anahtarı talep edilemez ve entegre edilemez.
- Hacı AI asistanı dahil tüm AI çağrıları Newell endpoint'leri üzerinden gerçekleştirilir.

### 🎨 Styling (Stil Kuralları)

NurYolu marka paletine kesinlikle uyulmalıdır:

| Renk | Kullanım Amacı |
|------|----------------|
| **Emerald Green** (`#1a6b4a`, `#2d8a63`) | Ana renk, butonlar, aktif durum |
| **Gold Accent** (`#d4a853`, `#f0c060`) | Vurgu, ödül, premium içerik |
| **Ivory Background** (`#f5f0e8`, `#faf7f2`) | Arka planlar, kartlar |
| **Deep Navy** (`#1a1a2e`) | Koyu mod arka planı |

Stil hedefi: Premium, huzurlu ve ruhani bir estetik. Yoğun renklerden ve agresif UI desenlerinden kaçınılır.

### 🌐 Localization (Yerelleştirme)

- Tüm UI metinleri varsayılan olarak **Türkçe** yazılır.
- Uygulamanın kurulmuş ton ve üslubu korunur: samimi, saygılı ve manevi bir dil kullanılır.
- Arapça dini ifadeler (Besmele, Selamünaleyküm vb.) orijinal yazımıyla korunur.
- Yeni özellik eklenirken mevcut Türkçe string yapısına uyum sağlanır.

---

## 3. General Development Rules

- Hiçbir zaman `expo start` veya `expo run` komutları çalıştırılmaz; geliştirme sunucusu zaten çalışmaktadır.
- Yeni bir özellik eklemeden önce `app/` dizinindeki mevcut rotalar incelenir; var olmayan rotalara navigasyon yapılmaz.
- Tüm bileşenler `useSafeAreaInsets()` ile güvenli alan insets'ini dikkate almalıdır.
- Kod kalitesi için `npm run lint` ve `npx tsc` komutları ile kontrol yapılır.
- Dokümantasyon dosyaları (`.md`, `.txt`) yalnızca açıkça talep edildiğinde oluşturulur.
