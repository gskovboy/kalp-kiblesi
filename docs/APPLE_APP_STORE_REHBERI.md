# Kalp Kıblesi — Apple App Store Derleme ve Yayınlama Rehberi

Bu rehber, **Kalp Kıblesi: Ezan & Namaz** (`com.kalpkiblesi.namaz`) uygulamasını **Antigravity Masaüstü** üzerinden iOS için derleyip **App Store Connect**'e yüklemek için gereken tüm teknik adımları ve kopyala-yapıştır mağaza içeriklerini içerir.

---

## 1. Projede iOS İçin Hazırlanan Yapılandırmalar (Tamamlandı ✅)

Kod tabanı iOS / App Store inceleme kurallarına göre hazırlandı:
- `app.json` → `ios` bloğuna `buildNumber: "1"`, `ITSAppUsesNonExemptEncryption: false`, Türkçe `NSLocationWhenInUseUsageDescription`, `LSApplicationQueriesSchemes`, `SKAdNetworkItems` ve Apple'ın zorunlu tuttuğu `privacyManifests` (`PrivacyInfo.xcprivacy`) eklendi.
- `components/ads/` → Banner, Geçiş (Interstitial) ve Ödüllü (Rewarded) reklam bileşenleri iOS ve Android reklam birimlerini (`EXPO_PUBLIC_IOS_*`) ayrı okuyacak şekilde güncellendi. Tüm reklam istekleri `requestNonPersonalizedAdsOnly: true` olarak ayarlandığı için ATT (App Tracking Transparency) zorunluluğu oluşmaz.
- `app/tools/en-yakin-cami.tsx` → iOS cihazlarda yol tarifi ve cami araması doğrudan **Apple Haritalar (Apple Maps)** üzerinden açılacak şekilde güncellendi.
- `app/premium.tsx` → Apple'ın zorunlu tuttuğu **Satın Alımları Geri Yükle** (*Daha önce satın aldıysanız geri yükleyin*) düğmesi mevcut.
- `app/settings.tsx` → Apple Guideline 5.1.1(v) uyarınca **uygulama içi kalıcı hesap silme** mevcut.
- `eas.json` → iOS (TestFlight / App Store) ve Android için Expo EAS derleme profilleri eklendi.

---

## 2. Derleme Öncesi Yapmanız Gereken 3 Hesap Ayarı

### A) Apple Developer & App Store Connect
1. [developer.apple.com](https://developer.apple.com) üzerinden **Apple Developer Program** üyeliğinizin aktif olduğundan emin olun.
2. **Identifiers** bölümünde Bundle ID oluşturun:
   - **Bundle ID:** `com.kalpkiblesi.namaz`
   - **Capabilities:** `Push Notifications` *(isteğe bağlı, yerel bildirimler ekstra capability gerektirmez)*
3. [appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **My Apps → + → New App**:
   - **Platform:** iOS
   - **Name:** `Kalp Kıblesi: Ezan & Namaz`
   - **Primary Language:** Turkish
   - **Bundle ID:** `com.kalpkiblesi.namaz`
   - **SKU:** `kalpkiblesi-ios-001`
   - **User Access:** Full Access

### B) Google AdMob (iOS Uygulaması ve Reklam Birimleri)
> **KRİTİK:** `app.json` içindeki `iosAppId` şu an Google'ın test kimliğidir (`ca-app-pub-3940256099942544~1458002511`). Yayınlamadan önce mutlaka gerçek iOS AdMob App ID ile değiştirin!

1. Google AdMob panelinde **Uygulamalar → Uygulama Ekle → iOS** seçin.
2. Oluşan **iOS Uygulama Kimliğini** (`ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`) `app.json` içindeki `"iosAppId"` alanına yazın.
3. iOS uygulaması altında 3 reklam birimi (Banner, Interstitial, Rewarded) oluşturup `.env` dosyanıza (ve EAS kullanacaksanız EAS Secrets'a) ekleyin:
   ```env
   EXPO_PUBLIC_IOS_BANNER_AD_UNIT_ID=ca-app-pub-XXXX/YYYY
   EXPO_PUBLIC_IOS_INTERSTITIAL_AD_UNIT_ID=ca-app-pub-XXXX/YYYY
   EXPO_PUBLIC_IOS_REWARDED_AD_UNIT_ID=ca-app-pub-XXXX/YYYY
   ```

### C) Uygulama İçi Satın Alma (App Store Connect + Adapty)
1. App Store Connect → Uygulamanız → **Monetization → In-App Purchases → +**:
   - **Type:** `Non-Consumable` *(Tek seferlik ömür boyu destekçi paketi)*
   - **Reference Name:** `Kalp Kiblesi Destekci`
   - **Product ID:** Android'dekiyle aynı veya net bir ID (ör. `kalpkiblesi_supporter_lifetime`)
   - **Price:** İstediğiniz fiyat kademesi (ör. ₺199,99)
   - **Localization (Turkish):**
     - Display Name: `Kalp Kıblesi Destekçisi`
     - Description: `Tüm reklamları kalıcı olarak kaldırır ve Kalp Kıblesi AI sınırsız kullanımını açar.`
   - **Review Screenshot:** Uygulamadaki `Destekçi Ol` ekranının ekran görüntüsünü ekleyin.
2. **Adapty Dashboard** → App Settings → **iOS SDK**:
   - Bundle ID (`com.kalpkiblesi.namaz`), App Store Connect **App-Specific Shared Secret** ve **In-App Purchase Key (.p8)** bilgilerini bağlayın.
   - `default` placement altındaki paywall ürününe bu iOS Product ID'sini ekleyin.
   - *(Önemli: Adapty SDK anahtarınız `EXPO_PUBLIC_ADAPTY_API_KEY` iOS ve Android için ortaktır.)*

---

## 3. Antigravity Masaüstü Programında iOS Derleme Adımları

Proje klasörünü **Antigravity Masaüstü** uygulamasında açın. Kullanacağınız bilgisayara göre **2 yöntemden** birini seçebilirsiniz:

### Yöntem A — Windows veya Mac Fark Etmeden Bulutta Derleme (Expo EAS — En Kolay ⭐)
Mac bilgisayarınız veya Xcode'unuz yoksa bile doğrudan Windows'tan iOS `.ipa` derleyip App Store Connect'e gönderebilirsiniz:

```bash
# 1. Bağımlılıkları kurun
npm install

# 2. Expo hesabınızla giriş yapın (ücretsiz hesap açabilirsiniz)
npx eas-cli login

# 3. Projeyi EAS'a bağlayın (ilk seferde app.json'a projectId ekler)
npx eas-cli init

# 4. .env içindeki EXPO_PUBLIC_* değişkenlerini EAS ortamına aktarın
npx eas-cli env:push --environment production

# 5. iOS üretim paketini (.ipa) derleyin (Apple Developer hesabınızı sorar, sertifikaları otomatik yönetir)
npx eas-cli build --platform ios --profile production

# 6. Derlenen .ipa dosyasını doğrudan App Store Connect / TestFlight'a gönderin
npx eas-cli submit --platform ios --latest
```

### Yöntem B — macOS + Xcode Üzerinde Yerel Derleme
Mac üzerinde yerel olarak derlemek isterseniz Antigravity terminalinde sırasıyla çalıştırın:

```bash
# 1. Bağımlılıkları kurun
npm install

# 2. iOS native projesini (.xcworkspace) app.json'dan oluşturun
npx expo prebuild --platform ios --clean

# 3. CocoaPods bağımlılıklarını yükleyin
cd ios && pod install && cd ..

# 4. Xcode'u açın (.xcodeproj DEĞİL, .xcworkspace açılmalı!)
open ios/*.xcworkspace
```

**Xcode içinde yapılacaklar:**
1. Sol panelde proje adına tıklayın → **Signing & Capabilities** sekmesinde **Team** olarak Apple Developer hesabınızı seçin, **Automatically manage signing** işaretli olsun.
2. Üst menüde cihaz olarak **Any iOS Device (arm64)** seçin.
3. Menüden **Product → Archive** tıklayın.
4. Arşiv bitince açılan Organizer penceresinde **Distribute App → App Store Connect → Upload** seçerek TestFlight / App Store Connect'e yükleyin.

---

## 4. App Store Connect Mağaza İçerikleri (Kopyala-Yapıştır)

### Temel Bilgiler
- **Name (Ad — maks. 30 karakter):**
  ```text
  Kalp Kıblesi: Ezan & Namaz
  ```
- **Subtitle (Alt Başlık — 30/30 karakter):**
  ```text
  Namaz Vakitleri, Kıble, Kur'an
  ```
- **Primary Category:** `Lifestyle` *(Yaşam Tarzı)*
- **Secondary Category:** `Reference` *(Başvuru)*
- **Age Rating (Yaş Derecelendirmesi):** `4+` *(Şiddet/kumar/yetişkin içerik yok; Dua duvarı için moderasyon, şikayet ve engelleme mevcut)*
- **Copyright:** `© 2026 Vestark`

### URL Bilgileri
- **Support URL (Destek URL'si):**
  ```text
  https://vestark.com/kalpkiblesi/
  ```
- **Marketing URL (Pazarlama URL'si):**
  ```text
  https://vestark.com/kalpkiblesi/
  ```
- **Privacy Policy URL (Gizlilik Politikası URL'si):**
  ```text
  https://vestark.com/kalpkiblesi/privacy-policy.html
  ```

### Promotional Text (Tanıtım Metni — 153 / 170 karakter)
```text
Diyanet uyumlu namaz vakitleri, hassas kıble pusulası, 114 sureli Kur'an-ı Kerim, reklamsız zikirmatik, dua kardeşliği ve Kalp Kıblesi AI tek uygulamada.
```

### Keywords (Anahtar Kelimeler — 98 / 100 karakter, boşluksuz virgülle)
```text
namaz,ezan,vakitleri,kıble,pusula,kuran,zikirmatik,imsakiye,dua,tesbih,diyanet,kaza,cami,islami,ai
```

### Description (Açıklama — Apple Kurallarına Tam Uyumlu)
```text
Kalp Kıblesi: Ezan & Namaz, günlük ibadetlerinizi düzenli ve huzurlu bir şekilde takip etmeniz için tasarlanmış kapsamlı bir İslami yaşam rehberidir.

ÖNE ÇIKAN ÖZELLİKLER

• Namaz Vakitleri ve Ezan Bildirimleri
Konumunuza veya seçtiğiniz şehre göre Diyanet hesaplama yöntemine uygun günlük namaz vakitlerini ve aylık imsakiyeyi takip edin. Vakit öncesi ve vakit girişi hatırlatıcılarını dilediğiniz gibi özelleştirin.

• Hassas Kıble Pusulası ve Yakındaki Camiler
Cihaz sensörleri yardımıyla bulunduğunuz yerden kıble yönünü kolayca bulun, Apple Haritalar desteğiyle çevrenizdeki en yakın camilere yol tarifi alın.

• Kur'an-ı Kerim ve Ayet Keşfi
114 sure ve 6236 ayeti okuyun, Türkçe meallerini inceleyin, sesli dinleyin ve kaldığınız yerden devam edin.

• Zikirmatik ve Kaza Namazı Takibi
Günlük tesbihat ve zikirlerinizi kaydedin, kaza namazı çizelgenizi düzenli olarak takip edin. Kur'an-ı Kerim, Namaz Vakitleri ve Zikirmatik ekranlarında reklam gösterilmez.

• Dua Kardeşliği
Toplulukla dua paylaşımları yapın, diğer kullanıcıların dualarına âmin deyin ve manevi paylaşımlarda bulunun.

• Kalp Kıblesi AI
Namaz, ibadetler ve İslami genel kültür hakkında merak ettiklerinizi yapay zekâ asistanına sorun. (Yapay zekâ yanıtları bilgilendirme amaçlıdır, fetva yerine geçmez.)

• Cuma Mesajları ve Tema Desteği
Sevdiklerinizle paylaşabileceğiniz Cuma mesajlarına ulaşın, açık veya koyu tema ile göz yormayan bir deneyim yaşayın.

• Kalp Kıblesi Destekçisi (Tek Seferlik Satın Alma)
İsteğe bağlı tek seferlik destekçi paketi ile tüm reklamları kalıcı olarak kaldırabilir ve Kalp Kıblesi AI özelliğini günlük limit olmadan kullanabilirsiniz. Otomatik yenilenen abonelik değildir.

Destek ve iletişim: info@vestark.com
Web: https://vestark.com/kalpkiblesi
```

### What's New in This Version (İlk Sürüm Notu)
```text
Kalp Kıblesi: Ezan & Namaz ilk sürümüyle yayında! Namaz vakitleri, kıble pusulası, Kur'an kütüphanesi, zikirmatik, dua kardeşliği ve Kalp Kıblesi AI artık iPhone'unuzda.
```

---

## 5. App Privacy (Uygulama Gizliliği) Beyanı

App Store Connect → **App Privacy** bölümünde şu seçimleri yapın:
- **Do you or your third-party partners collect data from this app?** → **Yes**
- **Data Used to Track You (Tracking):** **Hiçbirini işaretlemeyin** *(Reklamlar `requestNonPersonalizedAdsOnly: true` olduğu için IDFA takibi yok)*.
- **Toplanan Veri Türleri:**
  1. **Location → Precise Location & Coarse Location:** App Functionality *(Not Linked to You — sunucuda saklanmaz)* + Third-Party Advertising *(Coarse Location, AdMob)*.
  2. **Contact Info → Name & Email Address:** App Functionality *(Linked to You — yalnızca hesap açılırsa, Supabase)*.
  3. **Identifiers → User ID:** App Functionality *(Linked to You — Supabase / Adapty)*; **Device ID:** Third-Party Advertising & Analytics *(Not Linked to You — AdMob)*.
  4. **Purchases → Purchase History:** App Functionality & Analytics *(Linked to You — Adapty / StoreKit)*.
  5. **User Content → Other User Content:** App Functionality *(Linked to You — Dua paylaşımları/yorumları)*.
  6. **Usage Data → Product Interaction & Advertising Data:** Third-Party Advertising & Analytics *(Not Linked to You — AdMob)*.
  7. **Diagnostics → Crash Data & Performance Data:** Analytics & App Functionality *(Not Linked to You — AdMob)*.

---

## 6. App Review Information (Apple İnceleme Bilgileri)

App Store Connect → **App Review Information** bölümüne:
- **Contact Information:** Adınız, telefon numaranız, `info@vestark.com`
- **Sign-in required:** ✅ İşaretleyin ve Supabase'de **Auto Confirm User** ile oluşturduğunuz test hesabının e-posta ve şifresini girin.
- **Notes (İncelemeci Notu — İngilizce):**

```text
Core features (Prayer Times, Imsakiye, Qibla Compass, Quran Library, Dhikr Counter, Kaza Tracker, Nearby Mosques, and Kalp Kiblesi AI) are accessible without signing in.

Sign-in is only required to create posts/comments in the "Dua" community tab and view account history under "Profil".
To test sign-in:
1. Tap "Profil" or "Dua" in the bottom tab bar.
2. Tap "Giriş Yap" and sign in with the demo email and password provided above (no 2FA required).
3. Account deletion is available in-app under Profil -> Settings (gear icon) -> "Hesabımı Sil".
4. Moderation (report post/comment and block user) is available via the "..." menu on Dua posts/comments.

In-App Purchase ("Kalp Kıblesi Destekçisi") is an optional one-time non-consumable purchase that removes ads and unlocks unlimited AI messages. Restore Purchases is available on the Supporter screen and in Settings.

Location permission is optional (used for prayer times, Qibla direction, and nearby mosques); users can also select a city manually.
```

---

## 7. App Store Ekran Görüntüleri (iPhone)

Apple App Store Connect için en az **1 adet** (önerilen **4–6 adet**) **iPhone 6.9"** (`1320 × 2868 px` veya `1290 × 2796 px`) ekran görüntüsü gerekir:
- Mac üzerinde Xcode iOS Simulator (**iPhone 16 Pro Max**) açıp uygulamayı çalıştırarak `Cmd + S` ile gerçek iPhone ekran görüntüleri alabilirsiniz.
- **Önemli Apple kuralı:** App Store ekran görüntülerinde **Android gezinme çubuğu veya Android telefon çerçevesi bulunmamalıdır** — bu yüzden Android için hazırlanan `store-assets/screenshots/` yerine iOS Simulator'dan alınan iPhone ekran görüntülerini (veya iPhone çerçeveli halini) yükleyin.
- **Uygulama Simgesi:** `assets/images/icon.png` (`1024 × 1024 px`, şeffaflık/alfa kanalı olmadan) Expo prebuild / EAS tarafından otomatik olarak App Store ikonu olarak dahil edilir.
