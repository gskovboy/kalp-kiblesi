import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTextGeneration, NewellErrorCode } from '@fastshot/ai';
import { Colors, Shadow } from '@/constants/theme';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
}

const SUGGESTED_QUESTIONS = [
  'Namaz nasıl kılınır?',
  'Kuran okumak için ne gerekir?',
  'Ramazan ayının önemi nedir?',
  'Zekat nedir ve nasıl hesaplanır?',
  'Dua kabul olmak için ne yapmalıyım?',
  'İslam\'da sabır nasıl öğretilir?',
];

const SYSTEM_PROMPT = `Sen Hacı AI'sın - İslami konularda uzman, nazik ve bilgili bir asistansın.
Türkçe cevap veriyorsun. Kuran ayetleri, hadisler ve İslam alimleri kaynaklarından faydalanarak
doğru ve kapsamlı bilgi sunuyorsun. Cevaplarında hem Türkçe hem de Arapça alıntılar yapabilirsin.
Her zaman saygılı, güven verici ve dini değerlere uygun bir dil kullanıyorsun.`;

export default function HaciAIScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      text: 'Esselamü Aleyküm! Ben Hacı AI, İslami sorularınızda size yardımcı olmaya hazırım. 🌙\n\nNamez vakitleri, ibadetler, Kuran-ı Kerim, hadisler ve daha fazlası hakkında sormak istediğiniz her şeyi sorabilirsiniz.',
    },
  ]);
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList>(null);

  const { generateText, isLoading } = useTextGeneration({
    onError: (err) => {
      let msg = 'Bir hata oluştu. Lütfen tekrar deneyin.';
      if (err.code === NewellErrorCode.NETWORK_ERROR) {
        msg = 'İnternet bağlantısı yok. Lütfen bağlantınızı kontrol edin.';
      } else if (err.code === NewellErrorCode.PROJECT_VALIDATION_FAILED) {
        msg = 'Yapılandırma hatası. Lütfen uygulama ayarlarını kontrol edin.';
      }
      Alert.alert('Hata', msg);
    },
  });

  useEffect(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  const handleSend = async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isLoading) return;
    setInput('');

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: msgText };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const prompt = `${SYSTEM_PROMPT}\n\nSoru: ${msgText}\n\nCevap:`;
      const response = await generateText(prompt);
      if (response) {
        const assistantMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: response,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch {
      // Error handled in onError
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.role === 'system') return null;
    const isUser = item.role === 'user';
    return (
      <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.assistantBubble]}>
        {!isUser && (
          <View style={styles.assistantAvatar}>
            <Text style={styles.assistantAvatarText}>🕌</Text>
          </View>
        )}
        <View style={[styles.bubbleContent, isUser ? styles.userBubbleContent : styles.assistantBubbleContent]}>
          {!isUser && <Text style={styles.assistantName}>Hacı AI</Text>}
          <Text style={[styles.messageText, isUser ? styles.userMessageText : styles.assistantMessageText]}>
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>🕌</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>Hacı AI</Text>
            <Text style={styles.headerSubtitle}>İslami Asistan</Text>
          </View>
        </View>
        <View style={styles.onlineIndicator}>
          <View style={styles.onlineDot} />
          <Text style={styles.onlineText}>Aktif</Text>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            <>
              {isLoading && (
                <View style={styles.typingIndicator}>
                  <View style={styles.assistantAvatar}>
                    <Text style={styles.assistantAvatarText}>🕌</Text>
                  </View>
                  <View style={styles.typingBubble}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                    <Text style={styles.typingText}>Yazıyor...</Text>
                  </View>
                </View>
              )}
              {messages.length === 1 && (
                <View style={styles.suggestionsArea}>
                  <Text style={styles.suggestionsLabel}>Örnek Sorular</Text>
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <TouchableOpacity
                      key={q}
                      style={styles.suggestionChip}
                      onPress={() => handleSend(q)}
                    >
                      <Ionicons name="help-circle-outline" size={16} color={Colors.primary} />
                      <Text style={styles.suggestionText}>{q}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          }
          renderItem={renderMessage}
        />

        {/* Input Area */}
        <View style={[styles.inputArea, { paddingBottom: insets.bottom + 8 }]}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="İslami sorunuzu yazın..."
            placeholderTextColor={Colors.textMuted}
            multiline
            editable={!isLoading}
            returnKeyType="default"
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || isLoading) && styles.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!input.trim() || isLoading}
          >
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.card },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  headerAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  headerAvatarText: { fontSize: 22 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  headerSubtitle: { fontSize: 11, color: Colors.textMuted },
  onlineIndicator: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success },
  onlineText: { fontSize: 11, color: Colors.success, fontWeight: '600' },
  messageList: { padding: 16, gap: 12, paddingBottom: 8 },
  messageBubble: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  userBubble: { justifyContent: 'flex-end' },
  assistantBubble: { justifyContent: 'flex-start' },
  assistantAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  assistantAvatarText: { fontSize: 16 },
  bubbleContent: { maxWidth: '78%', borderRadius: 18, padding: 12 },
  userBubbleContent: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  assistantBubbleContent: { backgroundColor: Colors.card, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: Colors.border },
  assistantName: { fontSize: 11, color: Colors.primary, fontWeight: '700', marginBottom: 4 },
  messageText: { fontSize: 15, lineHeight: 22 },
  userMessageText: { color: '#fff' },
  assistantMessageText: { color: Colors.text },
  typingIndicator: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingVertical: 4 },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.card, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: Colors.border },
  typingText: { fontSize: 13, color: Colors.textMuted },
  suggestionsArea: { marginTop: 8, gap: 8 },
  suggestionsLabel: { fontSize: 13, fontWeight: '600', color: Colors.textMuted, marginBottom: 4 },
  suggestionChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: Colors.border },
  suggestionText: { fontSize: 13, color: Colors.text, flex: 1 },
  inputArea: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.card },
  textInput: { flex: 1, backgroundColor: Colors.background, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 11, fontSize: 15, color: Colors.text, maxHeight: 120, borderWidth: 1, borderColor: Colors.border },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  sendBtnDisabled: { backgroundColor: Colors.textMuted },
});
