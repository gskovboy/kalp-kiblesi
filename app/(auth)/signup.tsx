import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { isSupabaseConfigured } from '@/lib/supabase';

export default function SignupScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignup = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert('Bağlantı Gerekli', 'Kayıt olabilmek için Supabase bağlantısı gereklidir.');
      return;
    }
    if (!email.trim() || !password.trim() || !name.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen tüm alanları doldurun.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Hata', 'Şifre en az 6 karakter olmalıdır.');
      return;
    }
    setIsLoading(true);
    try {
      const { supabase } = await import('@/lib/supabase');
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } },
      });
      if (error) throw error;
      Alert.alert('Başarılı!', 'Hesabınız oluşturuldu. E-posta adresinizi doğrulamanız gerekebilir.', [
        { text: 'Giriş Yap', onPress: () => router.replace('/(auth)/login') },
      ]);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Kayıt olunamadı.';
      Alert.alert('Hata', msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={[styles.container, { paddingTop: insets.top, backgroundColor: C.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.card }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>

        <View style={styles.headerArea}>
          <Text style={[styles.title, { color: C.text }]}>Hesap Oluştur</Text>
          <Text style={[styles.subtitle, { color: C.textMuted }]}>Dua Kardeşliği topluluğuna katılın</Text>
        </View>

        <View style={styles.form}>
          <View style={[styles.inputWrapper, { backgroundColor: C.card, borderColor: C.border }]}>
            <Ionicons name="person-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: C.text }]}
              placeholder="Adınız"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              placeholderTextColor={C.textMuted}
            />
          </View>
          <View style={[styles.inputWrapper, { backgroundColor: C.card, borderColor: C.border }]}>
            <Ionicons name="mail-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: C.text }]}
              placeholder="E-posta adresi"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor={C.textMuted}
            />
          </View>
          <View style={[styles.inputWrapper, { backgroundColor: C.card, borderColor: C.border }]}>
            <Ionicons name="lock-closed-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { flex: 1, color: C.text }]}
              placeholder="Şifre (min. 6 karakter)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholderTextColor={C.textMuted}
            />
            <TouchableOpacity onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.textMuted} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[styles.signupBtn, { backgroundColor: C.primary }, isLoading && { backgroundColor: C.textMuted }]}
            onPress={handleSignup}
            disabled={isLoading}
          >
            <Text style={styles.signupBtnText}>{isLoading ? 'Kayıt Yapılıyor...' : 'Kayıt Ol'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/privacy-policy')}
            style={styles.privacyNotice}
          >
            <Text style={[styles.privacyNoticeText, { color: C.textMuted }]}>
              Kayıt olarak{' '}
              <Text style={[styles.privacyNoticeLink, { color: C.primary }]}>
                Gizlilik Politikası
              </Text>
              ’nı kabul etmiş olursunuz.
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: C.textMuted }]}>Zaten hesabınız var mı? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={[styles.footerLink, { color: C.primary }]}>Giriş Yap</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40, flexGrow: 1 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm, marginTop: 8, marginBottom: 8 },
  headerArea: { marginBottom: 32, marginTop: 20 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: 15 },
  form: { gap: 14 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, paddingHorizontal: 14, borderWidth: 1, ...Shadow.sm },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 14, fontSize: 15 },
  eyeBtn: { padding: 4 },
  signupBtn: { borderRadius: 16, paddingVertical: 16, alignItems: 'center', ...Shadow.md, marginTop: 4 },
  signupBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  privacyNotice: { alignItems: 'center', paddingTop: 4 },
  privacyNoticeText: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
  privacyNoticeLink: { fontWeight: '700', textDecorationLine: 'underline' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '700' },
});
