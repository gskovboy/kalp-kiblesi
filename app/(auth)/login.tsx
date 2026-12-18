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

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert('Bağlantı Gerekli', 'Giriş yapabilmek için Supabase bağlantısı gereklidir. Ayarlar bölümünden yapılandırabilirsiniz.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen e-posta ve şifrenizi girin.');
      return;
    }
    setIsLoading(true);
    try {
      const { supabase } = await import('@/lib/supabase');
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Giriş yapılamadı.';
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

        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={[styles.logo, { backgroundColor: C.primary }]}>
            <Text style={styles.logoEmoji}>🌙</Text>
          </View>
          <Text style={[styles.appName, { color: C.text }]}>Kalp Kıblesi</Text>
          <Text style={[styles.tagline, { color: C.textMuted }]}>{'Dua Kardeşliği\'ne Katılın'}</Text>
        </View>

        {!isSupabaseConfigured && (
          <View style={[styles.warningBanner, { backgroundColor: C.amber50, borderColor: C.goldLight }]}>
            <Ionicons name="warning-outline" size={18} color={C.warning} />
            <Text style={[styles.warningText, { color: C.goldDark }]}>Supabase henüz bağlanmadı. Giriş şu an kullanılamıyor.</Text>
          </View>
        )}

        {/* Form */}
        <View style={styles.form}>
          <View style={[styles.inputWrapper, { backgroundColor: C.card, borderColor: C.border }]}>
            <Ionicons name="mail-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: C.text }]}
              placeholder="E-posta adresi"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              placeholderTextColor={C.textMuted}
            />
          </View>
          <View style={[styles.inputWrapper, { backgroundColor: C.card, borderColor: C.border }]}>
            <Ionicons name="lock-closed-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { flex: 1, color: C.text }]}
              placeholder="Şifre"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="password"
              placeholderTextColor={C.textMuted}
            />
            <TouchableOpacity onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.textMuted} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: C.primary }, isLoading && { backgroundColor: C.textMuted }]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            <Text style={styles.loginBtnText}>{isLoading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: C.textMuted }]}>Hesabınız yok mu? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
            <Text style={[styles.footerLink, { color: C.primary }]}>Kayıt Ol</Text>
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
  logoArea: { alignItems: 'center', marginBottom: 32, marginTop: 20 },
  logo: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', ...Shadow.md, marginBottom: 14 },
  logoEmoji: { fontSize: 36 },
  appName: { fontSize: 26, fontWeight: '800', marginBottom: 6 },
  tagline: { fontSize: 15 },
  warningBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 14, marginBottom: 20, borderWidth: 1 },
  warningText: { flex: 1, fontSize: 13, lineHeight: 18 },
  form: { gap: 14 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, paddingHorizontal: 14, borderWidth: 1, ...Shadow.sm },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 14, fontSize: 15 },
  eyeBtn: { padding: 4 },
  loginBtn: { borderRadius: 16, paddingVertical: 16, alignItems: 'center', ...Shadow.md, marginTop: 4 },
  loginBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '700' },
});
