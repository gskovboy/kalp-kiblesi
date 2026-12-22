import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';

const SUPPORT_EMAIL = 'info@vestark.com';
const WEBSITE_URL = 'https://vestark.com/kalpkiblesi';

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [enSectionY, setEnSectionY] = useState(0);

  const jumpTo = (y: number) => {
    scrollRef.current?.scrollTo({ y, animated: true });
  };

  const openEmail = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
  };

  const openWebsite = () => {
    Linking.openURL(WEBSITE_URL);
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: C.card,
      alignItems: 'center',
      justifyContent: 'center',
      ...Shadow.sm,
    },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: C.text },
    langBar: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 10,
      paddingHorizontal: 20,
      paddingVertical: 10,
    },
    langBtn: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
    },
    langBtnPrimary: {
      backgroundColor: C.primary,
      borderColor: C.primary,
    },
    langBtnText: { fontSize: 13, fontWeight: '700', color: C.text },
    langBtnTextPrimary: { color: '#fff' },
    scrollContent: { padding: 20, gap: 20 },
    card: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: C.border,
      ...Shadow.sm,
      gap: 10,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: C.primary,
      borderBottomWidth: 2,
      borderBottomColor: C.gold,
      paddingBottom: 6,
    },
    meta: { fontSize: 12, color: C.textMuted },
    h3: { fontSize: 15, fontWeight: '700', color: C.primary, marginTop: 8 },
    p: { fontSize: 14, color: C.text, lineHeight: 21 },
    bullet: { fontSize: 14, color: C.text, lineHeight: 21, paddingLeft: 6 },
    noteBox: {
      backgroundColor: C.green50,
      borderLeftWidth: 4,
      borderLeftColor: C.primary,
      padding: 10,
      borderRadius: 8,
    },
    noteText: { fontSize: 13, color: C.text, lineHeight: 19, fontWeight: '600' },
    link: { fontSize: 14, color: C.primary, fontWeight: '700', textDecorationLine: 'underline' },
  });

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Gizlilik Politikası</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={s.langBar}>
        <TouchableOpacity style={[s.langBtn, s.langBtnPrimary]} onPress={() => jumpTo(0)}>
          <Text style={[s.langBtnText, s.langBtnTextPrimary]}>🇹🇷 Türkçe</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.langBtn} onPress={() => jumpTo(enSectionY)}>
          <Text style={s.langBtnText}>🇬🇧 English</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 24 }]}
      >
        {/* TÜRKÇE */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Gizlilik Politikası (Türkçe)</Text>
          <Text style={s.meta}>Yürürlük tarihi: 14 Aralık 2026 · Kalp Kıblesi: Ezan &amp; Namaz</Text>

          <Text style={s.p}>
            Bu Gizlilik Politikası, Kalp Kıblesi: Ezan &amp; Namaz uygulamasının (paket adı:
            com.kalpkiblesi.namaz) kişisel verilerinizi nasıl topladığını, kullandığını ve koruduğunu
            açıklar. Politika, 6698 sayılı KVKK ve GDPR esas alınarak hazırlanmıştır.
          </Text>

          <Text style={s.h3}>1. Veri Sorumlusu ve İletişim</Text>
          <Text style={s.p}>Uygulamanın geliştiricisi veri sorumlusudur. Soru ve talepleriniz için:</Text>
          <TouchableOpacity onPress={openEmail}>
            <Text style={s.link}>{SUPPORT_EMAIL}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={openWebsite}>
            <Text style={s.link}>{WEBSITE_URL}</Text>
          </TouchableOpacity>

          <Text style={s.h3}>2. Topladığımız Veriler</Text>
          <Text style={s.bullet}>
            • Konum (yaklaşık / hassas): Yalnızca izin verirseniz namaz vakitleri, kıble yönü, şehir
            tespiti ve yakındaki camiler için cihazınızda işlenir; kendi sunucularımızda saklanmaz.
            Vakitler için şehir/ülke veya koordinat bilgisi Aladhan servisine, yakındaki cami araması
            için koordinatlar OpenStreetMap Overpass servisine iletilir.
          </Text>
          <Text style={s.bullet}>
            • Hesap Bilgileri (ad, e-posta, şifre): Yalnızca hesap oluşturursanız Supabase üzerinden
            giriş ve hesap yönetimi için saklanır (şifreler hash’lenmiş tutulur).
          </Text>
          <Text style={s.bullet}>
            • Dua Paylaşımları ve Yorumlar: Dua duvarında paylaştığınız metin ve görünen ad Supabase’de
            tutulur ve diğer kullanıcılara açıktır. İsterseniz anonim paylaşabilirsiniz.
          </Text>
          <Text style={s.bullet}>
            • Yapay Zekâ Sohbet Mesajları: Hacı AI / Kalp Kıblesi AI ekranında yazdığınız sorular yanıt
            üretmek için Google Gemini API’ye iletilir. Sohbet geçmişi sunucularımızda saklanmaz.
          </Text>
          <Text style={s.bullet}>
            • Uygulama Tercihleri: Zikir sayaçları, favoriler, tema, bildirim tercihleri ve okuma
            ilerlemesi yalnızca cihazınızda saklanır.
          </Text>
          <Text style={s.bullet}>
            • Satın Alma Bilgileri: Google Play, Apple App Store ve Adapty üzerinden doğrulanır;
            kart bilgileriniz bize ulaşmaz.
          </Text>
          <Text style={s.bullet}>
            • Reklam Kimliği ve Cihaz Bilgileri: Ücretsiz sürümde reklam göstermek ve ölçümlemek için
            Google AdMob tarafından işlenir.
          </Text>

          <View style={s.noteBox}>
            <Text style={s.noteText}>
              Kuran-ı Kerim, Namaz Vakitleri ve Zikirmatik ekranlarında reklam gösterilmez.
            </Text>
          </View>

          <Text style={s.h3}>3. Üçüncü Taraf Hizmetler</Text>
          <Text style={s.p}>
            Google AdMob, Google Gemini API, Google Play &amp; Apple App Store Faturalandırma, Adapty,
            Supabase, Aladhan API, OpenStreetMap Overpass API ve AlQuran Cloud API kullanılır.
            Verilerinizi satmayız.
          </Text>

          <Text style={s.h3}>4. Yapay Zekâ Asistanı Hakkında</Text>
          <Text style={s.p}>
            Yapay zekâ yanıtları otomatik üretilir, hatalı olabilir ve fetva yerine geçmez. Dini konularda
            yetkili bir din görevlisine danışın; sohbetlere hassas kişisel bilgi yazmayın.
          </Text>

          <Text style={s.h3}>5. Hesap ve Veri Silme</Text>
          <Text style={s.p}>
            Hesabınızı ve cihazınızdaki verilerinizi uygulama içinden Ayarlar → Hesabımı Sil
            adımından veya kayıtlı e-posta adresinizden {SUPPORT_EMAIL} adresine “Hesap Silme Talebi”
            konulu e-posta göndererek silebilirsiniz. E-posta talepleri en geç 30 gün içinde işleme
            alınır.
          </Text>

          <Text style={s.h3}>6. Haklarınız ve Çocukların Gizliliği</Text>
          <Text style={s.p}>
            KVKK md. 11 ve GDPR kapsamındaki bilgi talep etme, düzeltme, silme ve itiraz haklarınız için
            bize yazabilirsiniz. Uygulama 13 yaş altına yönelik değildir.
          </Text>
        </View>

        {/* ENGLISH */}
        <View
          style={s.card}
          onLayout={(e) => setEnSectionY(e.nativeEvent.layout.y)}
        >
          <Text style={s.sectionTitle}>Privacy Policy (English)</Text>
          <Text style={s.meta}>Effective date: December 14, 2026 · Kalp Kıblesi: Ezan &amp; Namaz</Text>

          <Text style={s.p}>
            This Privacy Policy explains how Kalp Kıblesi: Ezan &amp; Namaz (package name:
            com.kalpkiblesi.namaz) collects, uses and protects your personal data in accordance with
            Turkish Law No. 6698 (KVKK) and the EU GDPR.
          </Text>

          <Text style={s.h3}>1. Data Controller &amp; Contact</Text>
          <Text style={s.p}>The developer of the App is the data controller. Contact:</Text>
          <TouchableOpacity onPress={openEmail}>
            <Text style={s.link}>{SUPPORT_EMAIL}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={openWebsite}>
            <Text style={s.link}>{WEBSITE_URL}</Text>
          </TouchableOpacity>

          <Text style={s.h3}>2. Data We Collect</Text>
          <Text style={s.bullet}>
            • Location (approximate / precise): Processed on-device only if permitted, to calculate prayer
            times, Qibla direction, your city and nearby mosques; not stored on our servers. City/country
            or coordinates are sent to Aladhan API for prayer times, and coordinates are sent to
            OpenStreetMap Overpass API when searching nearby mosques.
          </Text>
          <Text style={s.bullet}>
            • Account Data (name, email, password): Stored in Supabase only if you create an account
            (passwords are hashed).
          </Text>
          <Text style={s.bullet}>
            • Dua Posts &amp; Comments: Publicly stored in Supabase so community members can view them. You
            may post anonymously.
          </Text>
          <Text style={s.bullet}>
            • AI Chat Messages: Questions sent to Hacı AI / Kalp Kıblesi AI are processed via Google
            Gemini API to generate replies. Chat history is not stored on our servers.
          </Text>
          <Text style={s.bullet}>
            • App Preferences: Dhikr counters, favorites, theme, notification settings and reading
            progress are stored locally on your device.
          </Text>
          <Text style={s.bullet}>
            • Purchase Info: Verified via Google Play, Apple App Store and Adapty; your card details
            never reach us.
          </Text>
          <Text style={s.bullet}>
            • Advertising ID &amp; Device Info: Processed by Google AdMob to display and measure ads in
            the free version.
          </Text>

          <View style={s.noteBox}>
            <Text style={s.noteText}>
              No ads are shown on the Holy Quran, Prayer Times and Dhikr Counter screens.
            </Text>
          </View>

          <Text style={s.h3}>3. Third-Party Services</Text>
          <Text style={s.p}>
            We use Google AdMob, Google Gemini API, Google Play &amp; Apple App Store Billing, Adapty,
            Supabase, Aladhan API, OpenStreetMap Overpass API and AlQuran Cloud API. We do not sell
            your personal data.
          </Text>

          <Text style={s.h3}>4. AI Assistant Disclaimer</Text>
          <Text style={s.p}>
            AI responses are generated automatically, may contain inaccuracies and do not constitute a
            fatwa. Please consult a qualified scholar for religious rulings and avoid sharing sensitive
            personal details in chat.
          </Text>

          <Text style={s.h3}>5. Account &amp; Data Deletion</Text>
          <Text style={s.p}>
            You can delete your account and on-device data in the App via Settings → Delete My Account,
            or by emailing {SUPPORT_EMAIL} from your registered address with the subject “Account
            Deletion Request”. Email requests are processed within 30 days.
          </Text>

          <Text style={s.h3}>6. Your Rights &amp; Children’s Privacy</Text>
          <Text style={s.p}>
            You may exercise your access, rectification, erasure and objection rights under KVKK Art. 11
            and GDPR by emailing us. The App is not intended for children under 13.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
